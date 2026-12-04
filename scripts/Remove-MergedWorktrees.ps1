#Requires -Version 7.0
[CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'High')]
param(
    [string] $RepositoryPath = (Join-Path $PSScriptRoot '..'),
    [string] $Remote = 'origin',
    [string] $BaseBranch = 'main',
    [string] $GitHubRepository,
    [ValidateRange(0, 3650)] [int] $MergedAfterDays = 7,
    [ValidateRange(1, 3650)] [int] $PendingAfterDays = 7,
    [ValidateRange(1, 3650)] [int] $StaleAfterDays = 30,
    [string[]] $WorktreePath = @(),
    [string[]] $BranchName = @(),
    [string[]] $AllowedRoot = @(),
    [string[]] $ProtectedPath = @(),
    [string[]] $ManagedRoot = @(),
    [switch] $Apply,
    [switch] $ConfirmInactive,
    [switch] $AsJson
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false

function Invoke-CommandResult([string] $Command, [string[]] $Arguments) {
    if ($Command -eq 'git') { $Arguments = @('-c', 'core.longpaths=true') + $Arguments }
    $lines = @(& $Command @Arguments 2>&1)
    [pscustomobject]@{ Code = $LASTEXITCODE; Text = ($lines -join "`n") }
}

function Invoke-Git([string[]] $Arguments, [string] $At = $script:RepositoryPath, [string] $IndexFile) {
    $previousIndex = $env:GIT_INDEX_FILE
    try {
        if ($IndexFile) { $env:GIT_INDEX_FILE = $IndexFile }
        $result = Invoke-CommandResult git (@('--no-optional-locks', '-C', $At) + $Arguments)
    }
    finally { $env:GIT_INDEX_FILE = $previousIndex }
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
    $result = Invoke-CommandResult gh @('api', '--method', 'GET', '--paginate', '--slurp',
        "repos/$script:GitHubRepository/commits/$Head/pulls?per_page=100")
    if ($result.Code -ne 0) { throw 'GitHub indisponível; integração por PR não foi comprovada.' }
    foreach ($page in ($result.Text | ConvertFrom-Json -NoEnumerate)) {
        foreach ($pull in $page) { $pull }
    }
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

function Get-WorktreeBlock($Worktree) {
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
    $visibleIndex = Invoke-Git @('diff', '--cached', '--ita-visible-in-index', '--name-only', '-z') $path
    $committedIndex = Invoke-Git @('diff', '--cached', '--ita-invisible-in-index', '--name-only', '-z') $path
    if ($visibleIndex -cne $committedIndex) { return 'índice com intenção de adicionar; revisar antes da limpeza' }
    $pending = Get-PendingState $Worktree
    if ($pending.HasChanges -and -not $pending.CanRemove) {
        return 'alterações pendentes; exige branch sem alterações há pelo menos ' + $PendingAfterDays + ' dias'
    }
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

function Get-Candidate([string] $Kind, [string] $Target, [string] $Head, [string] $Branch, $Worktree = $null) {
    $row = [pscustomobject]@{
        Kind = $Kind; Target = $Target; Branch = $Branch; Head = $Head
        Eligible = $false; AgeDays = $null; BranchAgeDays = $null; HasPendingChanges = $null
        Integration = ''; Reason = ''; Action = 'Preservada'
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
            $block = Get-WorktreeBlock $Worktree
            if ($block) { $row.Reason = $block; return $row }
            $pending = Get-PendingState $Worktree
            $row.HasPendingChanges = $pending.HasChanges
            $row.BranchAgeDays = $pending.BranchAgeDays
        }
        elseif (@(Get-Worktrees | Where-Object { $_.Branch -ceq $Branch }).Count) {
            $row.Reason = 'branch em uma worktree; remova a worktree primeiro'; return $row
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
        $row.Eligible = $true
        $row.Action = 'Candidata'
        $row.Reason = if ($row.HasPendingChanges) { 'integrada; branch antiga com pendências; backup antes da remoção' }
                      else { 'integrada; confirmar que nenhuma sessão usa este trabalho' }
    }
    catch { $row.Reason = "verificação incompleta: $($_.Exception.Message)" }
    $row
}

function Get-Plan {
    foreach ($worktree in @(Get-Worktrees)) {
        Get-Candidate 'Worktree' $worktree.Path $worktree.Head $worktree.Branch $worktree
    }
    foreach ($line in (Invoke-Git @('for-each-ref', '--format=%(refname:short)|%(objectname)', 'refs/heads/')).Split("`n", [StringSplitOptions]::RemoveEmptyEntries)) {
        $parts = $line.Split('|')
        Get-Candidate 'Branch' $parts[0] $parts[1] $parts[0]
    }
}

function Assert-BaseCurrent {
    $script:baseHead = Invoke-Git @('rev-parse', '--verify', "refs/remotes/$Remote/$BaseBranch^{commit}")
    $remoteHead = Invoke-Git @('ls-remote', '--exit-code', $Remote, "refs/heads/$BaseBranch")
    if (($remoteHead -split '\s+')[0] -ne $script:baseHead) {
        throw "A base local está desatualizada. Execute git fetch --prune $Remote e tente novamente."
    }
}

function Get-WorktreeTrees([string] $Path) {
    $id = [Guid]::NewGuid().ToString('N')
    $index = Join-Path $script:runDirectory "$id.index"
    $pathspec = Join-Path $script:runDirectory "$id.paths"
    try {
        $staged = Invoke-Git @('write-tree') $Path
        Invoke-Git @('read-tree', $staged) $Path -IndexFile $index | Out-Null
        Invoke-Git @('add', '-u', '--', '.') $Path -IndexFile $index | Out-Null
        $working = Invoke-Git @('write-tree') $Path -IndexFile $index
        $untrackedPaths = Invoke-Git @('ls-files', '--others', '--exclude-standard', '-z') $Path
        Invoke-Git @('read-tree', '--empty') $Path -IndexFile $index | Out-Null
        if ($untrackedPaths) {
            [IO.File]::WriteAllText($pathspec, $untrackedPaths, [Text.UTF8Encoding]::new($false))
            Invoke-Git @('--literal-pathspecs', 'add', '--pathspec-from-file', $pathspec, '--pathspec-file-nul') $Path -IndexFile $index | Out-Null
        }
        $untracked = Invoke-Git @('write-tree') $Path -IndexFile $index
        [pscustomobject]@{ Index = $staged; Worktree = $working; Untracked = $untracked; HasUntracked = [bool] $untrackedPaths }
    }
    finally {
        foreach ($file in @($index, "$index.lock", $pathspec)) { if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file } }
    }
}

function New-BackupCommit([string] $Tree, [string[]] $Parents, [string] $Message) {
    $arguments = @('-c', 'user.name=Worktree cleanup', '-c', 'user.email=worktree-cleanup@localhost',
        '-c', 'commit.gpgsign=false', 'commit-tree', $Tree, '-m', $Message)
    foreach ($parent in $Parents) { $arguments += @('-p', $parent) }
    Invoke-Git $arguments
}

function Save-Backup($Row) {
    $id = [Guid]::NewGuid().ToString('N')
    $backupRef = "refs/worktree-cleanup/$id"
    $tip = $Row.Head
    $trees = $null
    $hasPending = $false
    if ($Row.Kind -eq 'Worktree') {
        $trees = Get-WorktreeTrees $Row.Target
        $headTree = Invoke-Git @('rev-parse', "$($Row.Head)^{tree}")
        $hasPending = $trees.Index -ne $headTree -or $trees.Worktree -ne $headTree -or $trees.HasUntracked
        if ($hasPending) {
            $indexCommit = New-BackupCommit $trees.Index @($Row.Head) 'Índice antes da limpeza manual'
            $parents = @($Row.Head, $indexCommit)
            if ($trees.HasUntracked) { $parents += New-BackupCommit $trees.Untracked @() 'Arquivos novos antes da limpeza manual' }
            # O formato de stash permite restaurar arquivos e staging sem alterar o checkout durante o backup.
            $tip = New-BackupCommit $trees.Worktree $parents 'Pendências antes da limpeza manual'
        }
    }
    Invoke-Git @('update-ref', $backupRef, $tip, ('0' * $Row.Head.Length)) | Out-Null
    $bundle = Join-Path $script:runDirectory "$id.bundle"
    Invoke-Git @('bundle', 'create', $bundle, $backupRef) | Out-Null
    Invoke-Git @('bundle', 'verify', $bundle) | Out-Null
    $backup = [pscustomobject]@{ Ref = $backupRef; Bundle = $bundle; Trees = $trees; HasPendingChanges = $hasPending }
    [pscustomobject]@{ Time = [DateTimeOffset]::UtcNow; Status = 'backup'; Item = $Row; Backup = $backup } |
        ConvertTo-Json -Depth 5 -Compress | Add-Content -LiteralPath $script:journal -Encoding utf8
    $backup
}

if ($Apply -and (-not $ConfirmInactive -or (-not $WorktreePath.Count -and -not $BranchName.Count))) {
    throw 'Para aplicar, selecione -WorktreePath e/ou -BranchName e informe -ConfirmInactive após encerrar as sessões correspondentes.'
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
$plan = @(Get-Plan)
$selectedPaths = @($WorktreePath | ForEach-Object { Get-AbsolutePath $_ })
foreach ($path in $selectedPaths) {
    if (-not @($plan | Where-Object { $_.Kind -eq 'Worktree' -and (Test-SamePath $_.Target $path) }).Count) {
        throw "Worktree não registrada: $path"
    }
}
foreach ($branch in $BranchName) {
    if (-not @($plan | Where-Object { $_.Kind -eq 'Branch' -and $_.Target -ceq $branch }).Count) {
        throw "Branch local não encontrada: $branch"
    }
}

$lock = $null
try {
    foreach ($row in $plan) {
        $selected = if ($row.Kind -eq 'Worktree') { @($selectedPaths | Where-Object { Test-SamePath $_ $row.Target }).Count -gt 0 }
                    else { $BranchName -ccontains $row.Target }
        if (-not $Apply -or -not $selected) { continue }
        Assert-BaseCurrent
        $fresh = if ($row.Kind -eq 'Worktree') {
            @(Get-Worktrees | Where-Object { Test-SamePath $_.Path $row.Target } | ForEach-Object {
                Get-Candidate 'Worktree' $_.Path $_.Head $_.Branch $_
            })
        }
        else {
            $head = Invoke-Git @('rev-parse', '--verify', "refs/heads/$($row.Branch)^{commit}")
            @(Get-Candidate 'Branch' $row.Target $head $row.Branch)
        }
        $fresh = @($fresh)
        if ($fresh.Count -ne 1 -or $fresh[0].Head -ne $row.Head) { throw 'O alvo mudou durante a execução; gere outro relatório.' }
        $row = $fresh[0]
        $index = [Array]::FindIndex($plan, [Predicate[object]] { param($item) $item.Kind -eq $row.Kind -and $item.Target -ceq $row.Target })
        $plan[$index] = $row
        if (-not $row.Eligible) { continue }
        if (-not $PSCmdlet.ShouldProcess($row.Target, 'Salvar backup e remover item integrado')) { $row.Action = 'Simulada'; continue }
        if (-not $lock) {
            $lockPath = Join-Path $script:commonDir 'worktree-cleanup.lock'
            $lock = [IO.File]::Open($lockPath, [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
            $script:runDirectory = Join-Path $script:commonDir ('worktree-cleanup/' + [DateTimeOffset]::UtcNow.ToString('yyyyMMddTHHmmssZ') + '-' + [Guid]::NewGuid().ToString('N'))
            [IO.Directory]::CreateDirectory($script:runDirectory) | Out-Null
            $script:journal = Join-Path $script:runDirectory 'actions.jsonl'
            Write-Host "Backups e registro: $script:runDirectory"
        }
        $backup = Save-Backup $row
        if ($row.Kind -eq 'Worktree') {
            $worktree = @(Get-Worktrees | Where-Object { Test-SamePath $_.Path $row.Target })
            if ($worktree.Count -ne 1 -or $worktree[0].Head -ne $row.Head -or (Get-WorktreeBlock $worktree[0])) {
                throw 'A worktree mudou ou deixou de ser segura após o backup.'
            }
            $trees = Get-WorktreeTrees $row.Target
            if ($trees.Index -ne $backup.Trees.Index -or $trees.Worktree -ne $backup.Trees.Worktree -or $trees.Untracked -ne $backup.Trees.Untracked) {
                throw 'As pendências mudaram após o backup; a worktree foi preservada.'
            }
            $latest = @(Get-Worktrees | Where-Object { Test-SamePath $_.Path $row.Target })
            if ($latest.Count -ne 1 -or $latest[0].Head -ne $row.Head -or $latest[0].Branch -cne $row.Branch) {
                throw 'O checkout mudou após o backup; a worktree foi preservada.'
            }
            if ($backup.HasPendingChanges -and -not (Get-PendingState $latest[0]).CanRemove) {
                throw 'A branch tem atividade recente; a worktree com pendências foi preservada.'
            }
            $removeArguments = @('worktree', 'remove')
            if ($backup.HasPendingChanges) { $removeArguments += '--force' }
            Invoke-Git ($removeArguments + @('--', $row.Target)) | Out-Null
        }
        else {
            if (@(Get-Worktrees | Where-Object { $_.Branch -ceq $row.Branch }).Count) { throw 'A branch voltou a ser usada em uma worktree.' }
            # O SHA esperado impede apagar commits que chegaram depois do relatório.
            Invoke-Git @('update-ref', '--no-deref', '-d', "refs/heads/$($row.Branch)", $row.Head) | Out-Null
        }
        $row.Action = 'Removida'
        [pscustomobject]@{ Time = [DateTimeOffset]::UtcNow; Status = 'removed'; Item = $row } |
            ConvertTo-Json -Depth 5 -Compress | Add-Content -LiteralPath $script:journal -Encoding utf8
    }
}
finally { if ($lock) { $lock.Dispose() } }

if ($AsJson) { ConvertTo-Json -InputObject @($plan) -Depth 4 }
else { $plan | Select-Object Kind, Target, Eligible, AgeDays, BranchAgeDays, HasPendingChanges, Integration, Reason, Action }
