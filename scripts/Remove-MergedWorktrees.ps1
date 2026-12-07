param(
    [string] $RepositoryPath = (Join-Path $PSScriptRoot '..'),
    [switch] $NoPause
)

function Wait-BeforeClosing {
    if ($NoPause) { return }
    if (-not ($PSVersionTable.PSEdition -eq 'Desktop' -or $IsWindows)) { return }
    if ([Environment]::CommandLine.IndexOf([IO.Path]::GetFileName($PSCommandPath), [StringComparison]::OrdinalIgnoreCase) -lt 0) { return }
    $parentId = (Get-CimInstance Win32_Process -Filter "ProcessId=$PID" -ErrorAction SilentlyContinue).ParentProcessId
    $parent = if ($parentId) { (Get-Process -Id $parentId -ErrorAction SilentlyContinue).ProcessName }
    if ($parent -in 'pwsh', 'powershell', 'cmd', 'bash', 'sh', 'zsh') { return }
    Write-Host ''
    Write-Host 'Pressione Enter para fechar...' -NoNewline
    try { [void][Console]::ReadLine() } catch { }
}

if ($PSVersionTable.PSVersion.Major -lt 7) {
    $pwsh = Get-Command pwsh -ErrorAction SilentlyContinue
    if ($pwsh) {
        & $pwsh.Source -NoProfile -File $PSCommandPath -RepositoryPath $RepositoryPath -NoPause
        $code = $LASTEXITCODE
    }
    else {
        Write-Host 'Este script exige o PowerShell 7 (pwsh). Instale com: winget install --id Microsoft.PowerShell -e' -ForegroundColor Red
        $code = 1
    }
    Wait-BeforeClosing
    exit $code
}

$failed = $false
try {
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false

function Get-GitResult([string[]] $Arguments, [string] $At = $RepositoryPath) {
    $output = @(& git --no-optional-locks -c core.longpaths=true -C $At @Arguments 2>&1)
    [pscustomobject]@{ Code = $LASTEXITCODE; Text = ($output -join "`n") }
}

function Get-Git([string[]] $Arguments, [string] $At = $RepositoryPath) {
    $result = Get-GitResult $Arguments $At
    if ($result.Code -ne 0) { throw "Falha no Git: $($Arguments[0]). $($result.Text.Trim())" }
    $result.Text
}

function Test-Within([string] $Path, [string] $Parent) {
    $pathRoot = [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath($Parent))
    $Path.Equals($pathRoot, $comparison) -or $Path.StartsWith($pathRoot + [IO.Path]::DirectorySeparatorChar, $comparison)
}

function Get-Worktrees {
    $entry = $null
    foreach ($field in (Get-Git @('worktree', 'list', '--porcelain', '-z')).Split([char]0)) {
        if ($field.StartsWith('worktree ')) {
            if ($entry) { [pscustomobject] $entry }
            $entry = @{ Kind = 'Worktree'; Target = [IO.Path]::GetFullPath($field.Substring(9)); Head = ''; Branch = ''
                Locked = $false; Prunable = $false; Dirty = $false; Reason = ''; Age = 0; Links = @() }
        }
        elseif ($field.StartsWith('HEAD ')) { $entry.Head = $field.Substring(5) }
        elseif ($field.StartsWith('branch refs/heads/')) { $entry.Branch = $field.Substring(18) }
        elseif ($field.StartsWith('locked')) { $entry.Locked = $true }
        elseif ($field.StartsWith('prunable')) { $entry.Prunable = $true }
    }
    if ($entry) { [pscustomobject] $entry }
}

function Get-LastActivity($Item) {
    $latest = [DateTimeOffset]::FromUnixTimeSeconds([long](Get-Git @('show', '-s', '--format=%ct', $Item.Head)))
    $logs = @()
    if ($Item.Branch) { $logs += Get-Git @('reflog', 'show', '-1', '--date=unix', '--format=%gD', "refs/heads/$($Item.Branch)") }
    if ($Item.Kind -eq 'Worktree') { $logs += Get-Git @('reflog', 'show', '-1', '--date=unix', '--format=%gD', 'HEAD') $Item.Target }
    foreach ($log in $logs) {
        if ($log -match '@\{(\d+)\}') {
            $date = [DateTimeOffset]::FromUnixTimeSeconds([long] $Matches[1])
            if ($date -gt $latest) { $latest = $date }
        }
    }
    $latest
}

function Test-Ancestor([string] $Commit, [string] $Tip) {
    $result = Get-GitResult @('merge-base', '--is-ancestor', $Commit, $Tip)
    if ($result.Code -notin 0, 1) { throw 'Não foi possível verificar a integração.' }
    $result.Code -eq 0
}

function Get-Integration($Item) {
    if (Test-Ancestor $Item.Head $baseHead) { return [pscustomobject]@{ MergedAt = $null } }
    if (-not $githubRepository) { return $null }
    if (-not $pulls.ContainsKey($Item.Head)) {
        $json = @(& gh api --method GET --paginate --slurp "repos/$githubRepository/commits/$($Item.Head)/pulls?per_page=100" 2>&1)
        if ($LASTEXITCODE -ne 0) { throw 'Não foi possível consultar os PRs no GitHub.' }
        $pulls[$Item.Head] = @(foreach ($page in (($json -join "`n") | ConvertFrom-Json -NoEnumerate)) { foreach ($pr in $page) { $pr } })
    }
    foreach ($pr in $pulls[$Item.Head]) {
        if (-not $pr.merged_at -or $pr.base.ref -cne 'main') { continue }
        if ($Item.Branch -and $pr.head.ref -cne $Item.Branch) { continue }
        if ($pr.head.sha -ne $Item.Head) {
            if (-not $Item.Branch -or (Get-GitResult @('cat-file', '-e', "$($pr.head.sha)^{commit}")).Code -ne 0) { continue }
            if (-not (Test-Ancestor $Item.Head $pr.head.sha)) { continue }
        }
        if ((Get-GitResult @('cat-file', '-e', "$($pr.merge_commit_sha)^{commit}")).Code -eq 0 -and (Test-Ancestor $pr.merge_commit_sha $baseHead)) {
            return [pscustomobject]@{ MergedAt = [DateTimeOffset] $pr.merged_at }
        }
    }
    $null
}

function Get-WorktreeBlock($Item, [object[]] $Worktrees) {
    $path = $Item.Target
    if (-not (Test-Path -LiteralPath $path -PathType Container)) { return 'pasta ausente' }
    $cursor = $path
    while ($cursor) {
        if ((Get-Item -LiteralPath $cursor -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { return 'link simbólico ou junction' }
        $cursor = [IO.Path]::GetDirectoryName($cursor)
    }
    if (@($Worktrees | Where-Object { $_.Target -ne $path -and (Test-Within $_.Target $path) }).Count) { return 'contém outra worktree' }
    if (-not $path.Equals([IO.Path]::GetFullPath((Get-Git @('rev-parse', '--show-toplevel') $path)), $comparison)) { return 'raiz Git inesperada' }
    if (-not $commonDir.Equals([IO.Path]::GetFullPath((Get-Git @('rev-parse', '--path-format=absolute', '--git-common-dir') $path)), $comparison)) { return 'outro repositório' }
    $gitDir = Get-Git @('rev-parse', '--absolute-git-dir') $path
    foreach ($state in @('MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer', 'BISECT_LOG', 'index.lock')) {
        if (Test-Path -LiteralPath (Join-Path $gitDir $state)) { return 'operação Git em andamento' }
    }
    $index = (Get-Git @('ls-files', '-v', '--stage', '-z') $path).Split([char]0)
    $tracked = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    foreach ($entry in $index) {
        $tab = $entry.IndexOf("`t")
        if ($tab -ge 0) { [void] $tracked.Add($entry.Substring($tab + 1)) }
    }
    if (@($index | Where-Object { $_ -cmatch '^[a-zS] |^[A-Z] 160000 ' }).Count) { return 'submódulo ou índice com alterações ocultas' }
    $Item.Dirty = [bool](Get-Git @('status', '--porcelain=v1', '-z', '--untracked-files=all') $path)
    if ($Item.Dirty -and -not $Item.Branch) { return 'pendências sem branch associada' }
    $links = [Collections.Generic.List[string]]::new()
    $directories = [Collections.Generic.Stack[string]]::new()
    $directories.Push($path)
    while ($directories.Count) {
        $directory = $directories.Pop()
        foreach ($file in [IO.Directory]::EnumerateFileSystemEntries($directory)) {
            if ([IO.Path]::GetFileName($file) -eq '.git') {
                if ($directory -ne $path) { return 'repositório Git aninhado' }
                continue
            }
            $attributes = [IO.File]::GetAttributes($file)
            if ($attributes -band [IO.FileAttributes]::ReparsePoint) {
                $targets = @((Get-Item -LiteralPath $file -Force).Target)
                $inside = $targets.Count -gt 0 -and -not @($targets | Where-Object { -not $_ -or -not (Test-Within ([IO.Path]::GetFullPath($_, $directory)) $path) }).Count
                if (-not $inside) { return 'link simbólico ou junction para fora da worktree' }
                if (-not $tracked.Contains($file.Substring($path.Length + 1).Replace('\', '/'))) { $links.Add($file) }
                continue
            }
            if ($attributes -band [IO.FileAttributes]::Directory) { $directories.Push($file) }
        }
    }
    $Item.Links = $links.ToArray()
    foreach ($file in (Get-Git @('ls-files', '--others', '--ignored', '--exclude-standard', '--directory', '-z') $path).Split([char]0)) {
        if ($file -and $file -notmatch '(^|/)(node_modules|bin|obj|dist|dist-ssr|coverage|coverage-results|TestResults|__pycache__|\.venv|\.pytest_cache|\.ruff_cache)/|(^|/)(coverage\.json|coverage\.cobertura\.xml|\.coverage)$') {
            return 'arquivos ignorados não descartáveis'
        }
    }
    $null
}

function Get-Reason($Item, [object[]] $Worktrees, [string[]] $PreservedBranches = @()) {
    try {
        if ($Item.Branch -match '^(main|master|develop|release(?:/.*)?)$') { return 'branch protegida' }
        if ($Item.Kind -eq 'Worktree') {
            if (@($protected | Where-Object { $Item.Target.Equals($_, $comparison) }).Count) { return 'checkout principal, atual ou do script' }
            if (@($managedRoots | Where-Object { Test-Within $Item.Target $_ }).Count) { return 'gerenciada pelo Codex' }
            if (-not @($allowedRoots | Where-Object { (Test-Within $Item.Target $_) -and -not $Item.Target.Equals($_, $comparison) }).Count) { return 'fora das pastas permitidas' }
            if ($Item.Locked -or $Item.Prunable) { return 'worktree bloqueada ou registro pendente' }
        }
        else {
            if ($PreservedBranches -ccontains $Item.Branch) { return 'branch em uma worktree preservada' }
            $symbolic = Get-GitResult @('symbolic-ref', '-q', "refs/heads/$($Item.Branch)")
            if ($symbolic.Code -eq 0) { return 'referência simbólica' }
            if ($symbolic.Code -ne 1) { throw 'Não foi possível verificar a branch.' }
        }
        $activity = Get-LastActivity $Item
        $Item.Age = [Math]::Floor(([DateTimeOffset]::UtcNow - $activity).TotalDays)
        $integration = Get-Integration $Item
        if (-not $integration) { return $(if ($Item.Age -ge 30) { 'antiga sem integração; revisar manualmente' } else { 'integração não comprovada' }) }
        if ($integration.MergedAt -and $integration.MergedAt -gt $activity) { $activity = $integration.MergedAt }
        $Item.Age = [Math]::Floor(([DateTimeOffset]::UtcNow - $activity).TotalDays)
        if ($Item.Kind -eq 'Worktree') { return Get-WorktreeBlock $Item $Worktrees }
    }
    catch { return "verificação incompleta: $($_.Exception.Message)" }
    $null
}

function Write-Verdict($Item) {
    if ($Item.Reason) { Write-Host "preservar ($($Item.Reason))" -ForegroundColor DarkGray }
    else { Write-Host 'EXCLUIR' -ForegroundColor Yellow }
}

function Get-Plan([string] $Stage = 'Analisando') {
    $worktrees = @(Get-Worktrees)
    $lines = @((Get-Git @('for-each-ref', '--format=%(refname:strip=2)|%(objectname)', 'refs/heads/')).Split("`n", [StringSplitOptions]::RemoveEmptyEntries))
    $total = $worktrees.Count + $lines.Count
    $done = 0
    foreach ($item in $worktrees) {
        $done++
        Write-Host "[$done/$total] $Stage worktree $([IO.Path]::GetRelativePath($primary, $item.Target)) ... " -NoNewline
        $item.Reason = Get-Reason $item $worktrees
        Write-Verdict $item
        $item
    }
    $preserved = @($worktrees | Where-Object Reason | ForEach-Object Branch | Where-Object { $_ })
    foreach ($line in $lines) {
        $done++
        $parts = $line.Split('|')
        Write-Host "[$done/$total] $Stage branch $($parts[0]) ... " -NoNewline
        $item = [pscustomobject]@{ Kind = 'Branch'; Target = $parts[0]; Branch = $parts[0]; Head = $parts[1]; Dirty = $false; Reason = ''; Age = 0 }
        $item.Reason = Get-Reason $item $worktrees $preserved
        Write-Verdict $item
        $item
    }
}

function Assert-BaseUnchanged {
    $local = Get-Git @('rev-parse', 'refs/remotes/origin/main')
    $remote = Get-Git @('ls-remote', '--exit-code', 'origin', 'refs/heads/main')
    if ($local -ne $baseHead -or ($remote -split '\s+')[0] -ne $baseHead) { throw 'A main mudou ou está desatualizada. Execute git fetch origin e rode novamente.' }
}

$comparison = if ($IsWindows) { [StringComparison]::OrdinalIgnoreCase } else { [StringComparison]::Ordinal }
$RepositoryPath = [IO.Path]::GetFullPath((Get-Git @('rev-parse', '--show-toplevel')))
$commonDir = [IO.Path]::GetFullPath((Get-Git @('rev-parse', '--path-format=absolute', '--git-common-dir')))
$primary = @(Get-Worktrees)[0].Target
$current = Get-GitResult @('rev-parse', '--show-toplevel') (Get-Location).Path
$protected = @($primary, (Split-Path $PSScriptRoot -Parent))
if ($current.Code -eq 0) { $protected += [IO.Path]::GetFullPath($current.Text) }
$allowedRoots = @('.claude/worktrees', 'apps/admin-frontend/.claude/worktrees', 'backend/.claude/worktrees') | ForEach-Object { Join-Path $primary $_ }
$managedRoots = @(foreach ($directory in @($env:USERPROFILE, $env:HOME)) { if ($directory) { Join-Path $directory '.codex/worktrees' } })
if ($env:CODEX_HOME) { $managedRoots += Join-Path $env:CODEX_HOME 'worktrees' }
$githubRepository = ''
if ((Get-Git @('remote', 'get-url', 'origin')) -match '^(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/)([^/]+/[^/]+?)(?:\.git)?$') { $githubRepository = $Matches[1] }
$pulls = @{}
$baseHead = Get-Git @('rev-parse', '--verify', 'refs/remotes/origin/main^{commit}')
Write-Host 'Conferindo se origin/main está atualizada (consulta o GitHub)...'
Assert-BaseUnchanged
Write-Host "Checkout principal: $primary"
Write-Host 'Analisando worktrees e branches (cada item pode consultar o GitHub)...'
$plan = @(Get-Plan)
Write-Host ''
$plan | Select-Object @{ Name = 'Tipo'; Expression = { $_.Kind } }, @{ Name = 'Alvo'; Expression = { if ($_.Kind -eq 'Worktree') { [IO.Path]::GetRelativePath($primary, $_.Target) } else { $_.Target } } },
    @{ Name = 'Ação'; Expression = { if ($_.Reason) { 'Preservar' } else { 'Excluir' } } }, @{ Name = 'Dias'; Expression = { $_.Age } },
    @{ Name = 'Motivo'; Expression = { if ($_.Reason) { $_.Reason } elseif ($_.Dirty) { 'integrada; pendências serão descartadas' } else { 'integrada' } } } |
    Format-Table -AutoSize -Wrap | Out-String -Width 200 | Write-Host
$candidates = @($plan | Where-Object { -not $_.Reason })
if (-not $candidates.Count) { Write-Host 'Nenhum item elegível para exclusão.'; return }
Write-Host "Excluir $($candidates.Count) item(ns), sem backup. Feche as sessões que usam esses caminhos."
Write-Host 'Enter ou Y confirma; outra resposta cancela: ' -NoNewline
$answer = [Console]::ReadLine()
if ($null -eq $answer -or ($answer -ne '' -and $answer -ine 'Y')) { Write-Host 'Limpeza cancelada.'; return }

$lock = [IO.File]::Open((Join-Path $commonDir 'worktree-cleanup.lock'), [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
try {
    Write-Host 'Reverificando antes de excluir...'
    Assert-BaseUnchanged
    $pulls.Clear()
    $fresh = @(Get-Plan 'Reverificando')
    foreach ($item in $candidates) {
        Assert-BaseUnchanged
        $verified = @($fresh | Where-Object { $_.Kind -eq $item.Kind -and $_.Target -ceq $item.Target })
        if ($verified.Count -ne 1 -or $verified[0].Head -ne $item.Head -or $verified[0].Branch -cne $item.Branch) { throw 'O alvo mudou após o relatório. Rode novamente.' }
        if ($verified[0].Reason) { Write-Host "Preservada: $($item.Target) — $($verified[0].Reason)"; continue }
        $worktrees = @(Get-Worktrees)
        Write-Host "Excluindo $($item.Kind.ToLower()) $($item.Target) ..."
        if ($item.Kind -eq 'Worktree') {
            $actual = @($worktrees | Where-Object { $_.Target -ceq $item.Target })
            if ($actual.Count -ne 1 -or $actual[0].Head -ne $item.Head -or $actual[0].Branch -cne $item.Branch) { throw 'O checkout mudou. Rode novamente.' }
            $reason = Get-Reason $actual[0] $worktrees
            if ($reason) { Write-Host "Preservada: $($item.Target) — $reason"; continue }
            $latest = @(Get-Worktrees | Where-Object { $_.Target -ceq $item.Target })
            if ($latest.Count -ne 1 -or $latest[0].Head -ne $item.Head -or $latest[0].Branch -cne $item.Branch) { throw 'O checkout mudou durante a verificação. Rode novamente.' }
            $removedLinks = @()
            $arguments = @('worktree', 'remove')
            if ($actual[0].Dirty) { $arguments += '--force' }
            try {
                foreach ($link in $actual[0].Links) {
                    $info = Get-Item -LiteralPath $link -Force
                    $record = [pscustomobject]@{ Path = $link; Type = $info.LinkType; Target = @($info.Target)[0] }
                    if ([IO.File]::GetAttributes($link) -band [IO.FileAttributes]::Directory) { [IO.Directory]::Delete($link) } else { [IO.File]::Delete($link) }
                    $removedLinks += $record
                }
                Get-Git ($arguments + @('--', $item.Target)) | Out-Null
            }
            catch {
                if (@(Get-Worktrees | Where-Object { $_.Target -ceq $item.Target }).Count) {
                    foreach ($link in $removedLinks) {
                        try { New-Item -ItemType $link.Type -Path $link.Path -Target $link.Target | Out-Null }
                        catch { Write-Host "Não foi possível restaurar o link $($link.Path): $($_.Exception.Message)" -ForegroundColor Red }
                    }
                }
                throw
            }
        }
        else {
            if (@($worktrees | Where-Object { $_.Branch -ceq $item.Branch }).Count) { Write-Host "Preservada: $($item.Branch) — ainda está em uma worktree"; continue }
            Get-Git @('update-ref', '--no-deref', '-d', "refs/heads/$($item.Branch)", $item.Head) | Out-Null
        }
        Write-Host "Removida: $($item.Target)"
    }
}
finally { $lock.Dispose() }
}
catch {
    Write-Host "Erro: $($_.Exception.Message)" -ForegroundColor Red
    $failed = $true
}
finally { Wait-BeforeClosing }
if ($failed) { exit 1 }
