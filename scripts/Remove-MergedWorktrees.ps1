#Requires -Version 7.0
[CmdletBinding()]
param(
    [string] $RepositoryPath = (Join-Path $PSScriptRoot '..'),
    [string] $Remote = 'origin',
    [string] $BaseBranch = 'main',
    [string] $GitHubRepository,
    [ValidateRange(0, 3650)] [int] $MergedAfterDays = 7,
    [ValidateRange(1, 3650)] [int] $PendingAfterDays = 7,
    [ValidateRange(1, 3650)] [int] $StaleAfterDays = 30,
    [string[]] $AllowedRoot = @(),
    [string[]] $ProtectedPath = @(),
    [string[]] $ManagedRoot = @()
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$script:pullCache = @{}

function Invoke-CommandResult([string] $Command, [string[]] $Arguments) {
    if ($Command -eq 'git') { $Arguments = @('-c', 'core.longpaths=true') + $Arguments }
    $lines = @(& $Command @Arguments 2>&1)
    [pscustomobject]@{ Code = $LASTEXITCODE; Text = ($lines -join "`n") }
}

function Invoke-Git([string[]] $Arguments, [string] $At = $script:RepositoryPath) {
    $result = Invoke-CommandResult git (@('--no-optional-locks', '-C', $At) + $Arguments)
    if ($result.Code -ne 0) { throw "Falha no Git: $($Arguments[0]) (código $($result.Code))." }
    $result.Text
}

function Test-Ancestor([string] $Commit, [string] $Tip) {
    $result = Invoke-CommandResult git @('-C', $script:RepositoryPath, 'merge-base', '--is-ancestor', $Commit, $Tip)
    if ($result.Code -notin 0, 1) { throw 'Não foi possível verificar a integração do commit.' }
    $result.Code -eq 0
}

function Get-AbsolutePath([string] $Path) {
    [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath($Path))
}

function Test-SamePath([string] $Left, [string] $Right) {
    [string]::Equals((Get-AbsolutePath $Left), (Get-AbsolutePath $Right), $script:pathComparison)
}

function Test-Within([string] $Path, [string] $Root) {
    (Test-SamePath $Path $Root) -or (Get-AbsolutePath $Path).StartsWith(
        (Get-AbsolutePath $Root) + [IO.Path]::DirectorySeparatorChar, $script:pathComparison)
}

function Test-ReparsePath([string] $Path) {
    $cursor = Get-AbsolutePath $Path
    while ($cursor) {
        if (Test-Path -LiteralPath $cursor) {
            if ((Get-Item -LiteralPath $cursor -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { return $true }
        }
        $cursor = [IO.Path]::GetDirectoryName($cursor)
    }
    $false
}

function Get-Worktrees {
    $entry = $null
    foreach ($field in (Invoke-Git @('worktree', 'list', '--porcelain', '-z')).Split([char]0)) {
        if ($field.StartsWith('worktree ')) {
            if ($entry) { [pscustomobject] $entry }
            $entry = @{ Path = (Get-AbsolutePath $field.Substring(9)); Head = ''; Branch = ''; Locked = $false; Prunable = $false }
        }
        elseif ($field.StartsWith('HEAD ')) { $entry.Head = $field.Substring(5) }
        elseif ($field.StartsWith('branch ')) { $entry.Branch = $field.Substring(7).Replace('refs/heads/', '') }
        elseif ($field.StartsWith('locked')) { $entry.Locked = $true }
        elseif ($field.StartsWith('prunable')) { $entry.Prunable = $true }
    }
    if ($entry) { [pscustomobject] $entry }
}

function Get-GitHubPulls([string] $Head) {
    if (-not $script:GitHubRepository) { return @() }
    if ($script:pullCache.ContainsKey($Head)) { return $script:pullCache[$Head] }
    $result = Invoke-CommandResult gh @('api', '--method', 'GET', '--paginate', '--slurp',
        "repos/$script:GitHubRepository/commits/$Head/pulls?per_page=100")
    if ($result.Code -ne 0) { throw 'GitHub indisponível; integração por PR não foi comprovada.' }
    $pulls = @(foreach ($page in ($result.Text | ConvertFrom-Json -NoEnumerate)) {
        foreach ($pull in $page) { $pull }
    })
    $script:pullCache[$Head] = $pulls
    $pulls
}

function Get-Integration([string] $Head, [string] $Branch) {
    if (Test-Ancestor $Head $script:baseHead) {
        return [pscustomobject]@{ Evidence = 'ancestral da base'; MergedAt = $null }
    }
    foreach ($pull in @(Get-GitHubPulls $Head)) {
        if (-not $pull.merged_at -or $pull.base.ref -cne $BaseBranch) { continue }
        if ($Branch -and $pull.head.ref -cne $Branch) { continue }
        if ($pull.head.sha -ne $Head) {
            if (-not $Branch) { continue }
            $exists = Invoke-CommandResult git @('-C', $script:RepositoryPath, 'cat-file', '-e', "$($pull.head.sha)^{commit}")
            if ($exists.Code -ne 0 -or -not (Test-Ancestor $Head $pull.head.sha)) { continue }
        }
        $exists = Invoke-CommandResult git @('-C', $script:RepositoryPath, 'cat-file', '-e', "$($pull.merge_commit_sha)^{commit}")
        if ($exists.Code -eq 0 -and (Test-Ancestor $pull.merge_commit_sha $script:baseHead)) {
            return [pscustomobject]@{ Evidence = "PR #$($pull.number) integrado"; MergedAt = [DateTimeOffset] $pull.merged_at }
        }
    }
    $null
}

function Get-LastActivity([string] $Head, [string] $Branch, [string] $Path) {
    $latest = [DateTimeOffset]::FromUnixTimeSeconds([long](Invoke-Git @('show', '-s', '--format=%ct', $Head)))
    $logs = @()
    if ($Path) { $logs += Invoke-Git @('reflog', 'show', '-1', '--date=unix', '--format=%gD', 'HEAD') $Path }
    if ($Branch) { $logs += Invoke-Git @('reflog', 'show', '-1', '--date=unix', '--format=%gD', "refs/heads/$Branch") }
    foreach ($line in $logs) {
        if ($line -match '@\{(\d+)\}') {
            $date = [DateTimeOffset]::FromUnixTimeSeconds([long] $Matches[1])
            if ($date -gt $latest) { $latest = $date }
        }
    }
    $latest
}

function Get-PendingState($Worktree) {
    $pending = [bool](Invoke-Git @('status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignore-submodules=none') $Worktree.Path)
    $age = if ($Worktree.Branch) {
        [Math]::Floor(([DateTimeOffset]::UtcNow - (Get-LastActivity $Worktree.Head $Worktree.Branch '')).TotalDays)
    } else { $null }
    [pscustomobject]@{ HasChanges = $pending; BranchAgeDays = $age; CanRemove = ($Worktree.Branch -and $age -ge $PendingAfterDays) }
}

function Get-WorktreeBlock($Worktree, [switch] $Quick) {
    $path = $Worktree.Path
    foreach ($protected in $script:protectedCheckouts) {
        if (Test-SamePath $path $protected) { return 'checkout principal, atual ou do script' }
    }
    foreach ($protected in $ProtectedPath) {
        if ((Test-Within $path $protected) -or (Test-Within $protected $path)) { return 'caminho protegido' }
    }
    foreach ($root in $script:managedRoots) {
        if (Test-Within $path $root) { return 'gerenciada pelo aplicativo; use a limpeza do Codex' }
    }
    if (-not @($script:allowedRoots | Where-Object { (Test-Within $path $_) -and -not (Test-SamePath $path $_) }).Count) {
        return 'fora das raízes permitidas'
    }
    if ($Worktree.Locked -or $Worktree.Prunable) { return 'worktree bloqueada ou registro pendente de revisão' }
    if (-not (Test-Path -LiteralPath $path -PathType Container)) { return 'diretório ausente; revisar registro manualmente' }
    if (Test-ReparsePath $path) { return 'caminho com link simbólico ou junction' }
    if (@(Get-Worktrees | Where-Object { -not (Test-SamePath $_.Path $path) -and (Test-Within $_.Path $path) }).Count) {
        return 'contém outra worktree'
    }
    if (-not (Test-SamePath (Invoke-Git @('rev-parse', '--show-toplevel') $path) $path)) { return 'raiz Git inesperada' }
    if (-not (Test-SamePath (Invoke-Git @('rev-parse', '--path-format=absolute', '--git-common-dir') $path) $script:commonDir)) {
        return 'worktree pertence a outro repositório'
    }
    foreach ($state in @('MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer', 'BISECT_LOG', 'index.lock')) {
        if (Test-Path -LiteralPath (Invoke-Git @('rev-parse', '--path-format=absolute', '--git-path', $state) $path)) {
            return 'operação Git em andamento'
        }
    }
    $indexEntries = (Invoke-Git @('ls-files', '-v', '-z') $path).Split([char]0)
    if (@($indexEntries | Where-Object { $_ -cmatch '^[a-zS] ' }).Count) { return 'índice com arquivos ocultos; revisar antes da limpeza' }
    $pending = Get-PendingState $Worktree
    if ($pending.HasChanges -and -not $pending.CanRemove) {
        return 'alterações pendentes; exige branch sem alterações há pelo menos ' + $PendingAfterDays + ' dias'
    }
    if ($Quick) { return $null }
    $submodules = Invoke-Git @('ls-files', '--stage') $path
    if ($submodules -match '(?m)^160000 ') { return 'contém submódulos' }
    $directories = [Collections.Generic.Stack[string]]::new()
    $directories.Push($path)
    while ($directories.Count) {
        $directory = $directories.Pop()
        foreach ($item in [IO.Directory]::EnumerateFileSystemEntries($directory)) {
            if ([IO.Path]::GetFileName($item) -eq '.git') {
                if (-not (Test-SamePath $directory $path)) { return 'contém um repositório Git aninhado' }
                continue
            }
            $attributes = [IO.File]::GetAttributes($item)
            if ($attributes -band [IO.FileAttributes]::ReparsePoint) { return 'contém link simbólico ou junction' }
            if ($attributes -band [IO.FileAttributes]::Directory) { $directories.Push($item) }
        }
    }
    $ignored = (Invoke-Git @('ls-files', '--others', '--ignored', '--exclude-standard', '-z') $path).Split([char]0)
    foreach ($file in $ignored) {
        if (-not $file) { continue }
        if ($file -notmatch '(^|/)(node_modules|bin|obj|dist|dist-ssr|coverage|coverage-results|TestResults|__pycache__|\.venv|\.pytest_cache|\.ruff_cache)/' -and
            $file -notmatch '(^|/)(coverage\.json|coverage\.cobertura\.xml|\.coverage)$') {
            return 'arquivos ignorados que precisam ser preservados'
        }
    }
    $null
}

function Get-Candidate([string] $Kind, [string] $Target, [string] $Head, [string] $Branch, $Worktree = $null, [object[]] $PlannedWorktrees = @()) {
    $row = [pscustomobject]@{
        Kind = $Kind; Target = $Target; Branch = $Branch; Head = $Head
        Eligible = $false; AgeDays = $null; BranchAgeDays = $null; HasPendingChanges = $null
        Integration = ''; Reason = ''
    }
    try {
        if ($Branch -match '^(main|master|develop|release(?:/.*)?)$' -or $Branch -ceq $BaseBranch) {
            $row.Reason = 'branch protegida'; return $row
        }
        if ($Kind -eq 'Branch') {
            $symbolic = Invoke-CommandResult git @('-C', $script:RepositoryPath, 'symbolic-ref', '-q', "refs/heads/$Branch")
            if ($symbolic.Code -eq 0) { $row.Reason = 'referência simbólica; revisar manualmente'; return $row }
            if ($symbolic.Code -ne 1) { throw 'Não foi possível verificar a referência da branch.' }
        }
        if ($Worktree) {
            $block = Get-WorktreeBlock $Worktree -Quick
            if ($block) { $row.Reason = $block; return $row }
            $pending = Get-PendingState $Worktree
            $row.HasPendingChanges = $pending.HasChanges
            $row.BranchAgeDays = $pending.BranchAgeDays
        }
        else {
            foreach ($attached in @(Get-Worktrees | Where-Object { $_.Branch -ceq $Branch })) {
                if (-not @($PlannedWorktrees | Where-Object { Test-SamePath $_.Target $attached.Path }).Count) {
                    $row.Reason = 'branch em uma worktree preservada'; return $row
                }
            }
        }
        $activity = Get-LastActivity $Head $Branch $(if ($Worktree) { $Worktree.Path } else { '' })
        $integration = Get-Integration $Head $Branch
        if ($integration -and $integration.MergedAt -and $integration.MergedAt -gt $activity) { $activity = $integration.MergedAt }
        $row.AgeDays = [Math]::Floor(([DateTimeOffset]::UtcNow - $activity).TotalDays)
        if (-not $integration) {
            $row.Reason = if ($row.AgeDays -ge $StaleAfterDays) { 'antiga sem integração comprovada; somente revisão' } else { 'integração não comprovada' }
            return $row
        }
        $row.Integration = $integration.Evidence
        if ($row.AgeDays -lt $MergedAfterDays) { $row.Reason = 'dentro do prazo de retenção'; return $row }
        if ($Worktree) {
            $block = Get-WorktreeBlock $Worktree
            if ($block) { $row.Reason = $block; return $row }
        }
        $row.Eligible = $true
        $row.Reason = if ($row.HasPendingChanges) { 'integrada; branch antiga; pendências serão descartadas' }
                      else { 'integrada e fora do prazo de retenção' }
    }
    catch { $row.Reason = "verificação incompleta: $($_.Exception.Message)" }
    $row
}

function Get-Plan {
    $worktreeRows = @(foreach ($worktree in @(Get-Worktrees)) {
        Get-Candidate 'Worktree' $worktree.Path $worktree.Head $worktree.Branch $worktree
    })
    $worktreeRows
    $planned = @($worktreeRows | Where-Object Eligible)
    foreach ($line in (Invoke-Git @('for-each-ref', '--format=%(refname:short)|%(objectname)', 'refs/heads/')).Split("`n", [StringSplitOptions]::RemoveEmptyEntries)) {
        $parts = $line.Split('|')
        Get-Candidate 'Branch' $parts[0] $parts[1] $parts[0] -PlannedWorktrees $planned
    }
}

function Assert-BaseCurrent {
    $script:baseHead = Invoke-Git @('rev-parse', '--verify', "refs/remotes/$Remote/$BaseBranch^{commit}")
    $remoteHead = Invoke-Git @('ls-remote', '--exit-code', $Remote, "refs/heads/$BaseBranch")
    if (($remoteHead -split '\s+')[0] -ne $script:baseHead) {
        throw "A base local está desatualizada. Execute git fetch --prune $Remote e tente novamente."
    }
}

$script:pathComparison = if ($IsWindows) { [StringComparison]::OrdinalIgnoreCase } else { [StringComparison]::Ordinal }
$script:RepositoryPath = Get-AbsolutePath $RepositoryPath
$script:RepositoryPath = Get-AbsolutePath (Invoke-Git @('rev-parse', '--show-toplevel'))
$script:commonDir = Get-AbsolutePath (Invoke-Git @('rev-parse', '--path-format=absolute', '--git-common-dir'))
$primary = @(Get-Worktrees)[0].Path
$script:protectedCheckouts = @($primary, (Split-Path $PSScriptRoot -Parent))
$current = Invoke-CommandResult git @('-C', (Get-Location).Path, 'rev-parse', '--show-toplevel')
if ($current.Code -eq 0) { $script:protectedCheckouts += $current.Text }
$script:allowedRoots = @(
    (Join-Path $primary '.claude/worktrees'),
    (Join-Path $primary 'apps/admin-frontend/.claude/worktrees'),
    (Join-Path $primary 'backend/.claude/worktrees')
) + $AllowedRoot
$script:managedRoots = @($ManagedRoot)
if ($env:USERPROFILE) { $script:managedRoots += Join-Path $env:USERPROFILE '.codex/worktrees' }
if ($env:HOME) { $script:managedRoots += Join-Path $env:HOME '.codex/worktrees' }
if ($env:CODEX_HOME) { $script:managedRoots += Join-Path $env:CODEX_HOME 'worktrees' }
if (-not $GitHubRepository) {
    $remoteUrl = Invoke-Git @('remote', 'get-url', $Remote)
    if ($remoteUrl -match '^https://github\.com/([^/]+/[^/]+?)(?:\.git)?/?$' -or
        $remoteUrl -match '^(?:git@github\.com:|ssh://git@github\.com/)([^/]+/[^/]+?)(?:\.git)?$') {
        $script:GitHubRepository = $Matches[1]
    }
}
if ($GitHubRepository -and $GitHubRepository -notmatch '^[\w.-]+/[\w.-]+$') { throw 'Repositório GitHub inválido.' }
Assert-BaseCurrent
Write-Host 'Analisando worktrees e branches locais...'
$plan = @(Get-Plan)
Write-Host "Checkout principal: $primary"
$plan | Select-Object @{ Name = 'Tipo'; Expression = { $_.Kind } },
    @{ Name = 'Alvo'; Expression = {
        if ($_.Kind -eq 'Worktree' -and (Test-Within $_.Target $primary)) { [IO.Path]::GetRelativePath($primary, $_.Target) }
        else { $_.Target }
    } },
    @{ Name = 'Ação'; Expression = { if ($_.Eligible) { 'Excluir' } else { 'Preservar' } } },
    @{ Name = 'Motivo'; Expression = { $_.Reason } } |
    Format-Table -AutoSize -Wrap | Out-String -Width 200 | Write-Host
$candidates = @($plan | Where-Object Eligible)
if (-not $candidates.Count) { Write-Host 'Nenhum item elegível para exclusão.'; return }
$worktreeCount = @($candidates | Where-Object Kind -eq 'Worktree').Count
$branchCount = @($candidates | Where-Object Kind -eq 'Branch').Count
Write-Host "Excluir: $worktreeCount worktree(s) e $branchCount branch(es) locais. Sem backup; pendências elegíveis serão descartadas."
Write-Host 'Feche as sessões e editores que utilizam esses caminhos.'
Write-Host 'Enter ou Y confirma a exclusão de todos os itens marcados; outra resposta cancela: ' -NoNewline
$answer = [Console]::ReadLine()
if ($null -eq $answer -or ($answer -ne '' -and $answer -ine 'Y')) { Write-Host 'Limpeza cancelada.'; return }

$lock = $null
$removed = 0
try {
    $lockPath = Join-Path $script:commonDir 'worktree-cleanup.lock'
    $lock = [IO.File]::Open($lockPath, [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
    foreach ($row in $candidates) {
        $script:pullCache.Clear()
        Assert-BaseCurrent
        if ($row.Kind -eq 'Worktree') {
            $worktree = @(Get-Worktrees | Where-Object { Test-SamePath $_.Path $row.Target })
            if ($worktree.Count -ne 1 -or $worktree[0].Head -ne $row.Head -or $worktree[0].Branch -cne $row.Branch) {
                throw 'O checkout mudou após o relatório; gere uma nova análise.'
            }
            $fresh = Get-Candidate 'Worktree' $worktree[0].Path $worktree[0].Head $worktree[0].Branch $worktree[0]
            if (-not $fresh.Eligible) { Write-Host "Preservada: $($row.Target) — $($fresh.Reason)"; continue }
            $pending = Get-PendingState $worktree[0]
            if ($pending.HasChanges -and -not $pending.CanRemove) { throw 'A branch com pendências teve atividade recente; gere uma nova análise.' }
            $latest = @(Get-Worktrees | Where-Object { Test-SamePath $_.Path $row.Target })
            if ($latest.Count -ne 1 -or $latest[0].Head -ne $row.Head -or $latest[0].Branch -cne $row.Branch) {
                throw 'O checkout mudou durante a verificação; gere uma nova análise.'
            }
            $arguments = @('worktree', 'remove')
            if ($pending.HasChanges) { $arguments += '--force' }
            Invoke-Git ($arguments + @('--', $row.Target)) | Out-Null
        }
        else {
            $head = Invoke-Git @('rev-parse', '--verify', "refs/heads/$($row.Branch)^{commit}")
            if ($head -ne $row.Head) { throw 'A branch mudou após o relatório; gere uma nova análise.' }
            $fresh = Get-Candidate 'Branch' $row.Target $head $row.Branch
            if (-not $fresh.Eligible) { Write-Host "Preservada: $($row.Target) — $($fresh.Reason)"; continue }
            if (@(Get-Worktrees | Where-Object { $_.Branch -ceq $row.Branch }).Count) { throw 'A branch voltou a ser usada em uma worktree.' }
            # O SHA esperado impede apagar commits que chegaram depois do relatório.
            Invoke-Git @('update-ref', '--no-deref', '-d', "refs/heads/$($row.Branch)", $row.Head) | Out-Null
        }
        $removed++
        Write-Host "Removida: $($row.Target)"
    }
}
finally { if ($lock) { $lock.Dispose() } }
Write-Host "Limpeza concluída: $removed item(ns) removido(s)."
