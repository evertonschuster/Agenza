Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
Import-Module (Join-Path $PSScriptRoot 'CleanupRules.psm1')

function Invoke-NativeCommand([string] $Command, [string[]] $Arguments) {
    if ($Command -eq 'git') { $Arguments = @('-c', 'core.longpaths=true') + $Arguments }
    $lines = @(& $Command @Arguments 2>&1)
    [pscustomobject]@{ Code = $LASTEXITCODE; Text = ($lines -join "`n") }
}

function Invoke-RepositoryGit($Repository, [string[]] $Arguments, [string] $At = $Repository.Root) {
    $result = Invoke-NativeCommand git (@('--no-optional-locks', '-C', $At) + $Arguments)
    if ($result.Code -ne 0) { throw "Falha no Git: $($Arguments[0]) (código $($result.Code))." }
    $result.Text
}

function Test-CommitAncestor($Repository, [string] $Commit, [string] $Tip) {
    $result = Invoke-NativeCommand git @('-C', $Repository.Root, 'merge-base', '--is-ancestor', $Commit, $Tip)
    if ($result.Code -notin 0, 1) { throw 'Não foi possível verificar a integração do commit.' }
    $result.Code -eq 0
}

function Test-CommitExists($Repository, [string] $Commit) {
    (Invoke-NativeCommand git @('-C', $Repository.Root, 'cat-file', '-e', "${Commit}^{commit}")).Code -eq 0
}

function Get-RepositoryWorktrees($Repository) {
    $entry = $null
    foreach ($field in (Invoke-RepositoryGit $Repository @('worktree', 'list', '--porcelain', '-z')).Split([char]0)) {
        if ($field.StartsWith('worktree ')) {
            if ($entry) { [pscustomobject] $entry }
            $entry = @{ Path = (Get-NormalizedPath $field.Substring(9)); Head = ''; Branch = ''; Locked = $false; Prunable = $false }
        }
        elseif ($field.StartsWith('HEAD ')) { $entry.Head = $field.Substring(5) }
        elseif ($field.StartsWith('branch refs/heads/')) { $entry.Branch = $field.Substring(18) }
        elseif ($field.StartsWith('locked')) { $entry.Locked = $true }
        elseif ($field.StartsWith('prunable')) { $entry.Prunable = $true }
    }
    if ($entry) { [pscustomobject] $entry }
}

function Get-RepositoryBranches($Repository) {
    $text = Invoke-RepositoryGit $Repository @('for-each-ref', '--format=%(refname:strip=2)|%(objectname)', 'refs/heads/')
    foreach ($line in $text.Split("`n", [StringSplitOptions]::RemoveEmptyEntries)) {
        $parts = $line.Split('|')
        [pscustomobject]@{ Name = $parts[0]; Head = $parts[1] }
    }
}

function Get-VerifiedBaseHead($Repository) {
    $local = Invoke-RepositoryGit $Repository @('rev-parse', '--verify', "refs/remotes/$($Repository.Remote)/$($Repository.BaseBranch)^{commit}")
    $remote = Invoke-RepositoryGit $Repository @('ls-remote', '--exit-code', $Repository.Remote, "refs/heads/$($Repository.BaseBranch)")
    if (($remote -split '\s+')[0] -ne $local) {
        throw "A base local está desatualizada. Execute git fetch --prune $($Repository.Remote) e tente novamente."
    }
    $local
}

function Get-CommitPullRequests($Repository, [string] $Head) {
    if (-not $Repository.GitHubRepository) { return @() }
    if ($Repository.PullCache.ContainsKey($Head)) { return $Repository.PullCache[$Head] }
    $result = Invoke-NativeCommand gh @('api', '--method', 'GET', '--paginate', '--slurp',
        "repos/$($Repository.GitHubRepository)/commits/$Head/pulls?per_page=100")
    if ($result.Code -ne 0) { throw 'GitHub indisponível; integração por PR não foi comprovada.' }
    $pulls = @(foreach ($page in ($result.Text | ConvertFrom-Json -NoEnumerate)) { foreach ($pull in $page) { $pull } })
    $Repository.PullCache[$Head] = $pulls
    $pulls
}

function Get-CommitIntegration($Repository, [string] $Head, [string] $Branch, [string] $BaseHead) {
    if (Test-CommitAncestor $Repository $Head $BaseHead) {
        return [pscustomobject]@{ Evidence = 'ancestral da base'; MergedAt = $null }
    }
    foreach ($pull in @(Get-CommitPullRequests $Repository $Head)) {
        if (-not $pull.merged_at -or $pull.base.ref -cne $Repository.BaseBranch) { continue }
        if ($Branch -and $pull.head.ref -cne $Branch) { continue }
        if ($pull.head.sha -ne $Head) {
            if (-not $Branch -or -not (Test-CommitExists $Repository $pull.head.sha)) { continue }
            if (-not (Test-CommitAncestor $Repository $Head $pull.head.sha)) { continue }
        }
        if ((Test-CommitExists $Repository $pull.merge_commit_sha) -and (Test-CommitAncestor $Repository $pull.merge_commit_sha $BaseHead)) {
            return [pscustomobject]@{ Evidence = "PR #$($pull.number) integrado"; MergedAt = [DateTimeOffset] $pull.merged_at }
        }
    }
    $null
}

function Get-RepositoryActivity($Repository, [string] $Head, [string] $Branch, [string] $Path) {
    $branchActivity = [DateTimeOffset]::FromUnixTimeSeconds([long](Invoke-RepositoryGit $Repository @('show', '-s', '--format=%ct', $Head)))
    if ($Branch) {
        $log = Invoke-RepositoryGit $Repository @('reflog', 'show', '-1', '--date=unix', '--format=%gD', "refs/heads/$Branch")
        if ($log -match '@\{(\d+)\}') {
            $date = [DateTimeOffset]::FromUnixTimeSeconds([long] $Matches[1])
            if ($date -gt $branchActivity) { $branchActivity = $date }
        }
    }
    $activity = $branchActivity
    if ($Path) {
        $log = Invoke-RepositoryGit $Repository @('reflog', 'show', '-1', '--date=unix', '--format=%gD', 'HEAD') $Path
        if ($log -match '@\{(\d+)\}') {
            $date = [DateTimeOffset]::FromUnixTimeSeconds([long] $Matches[1])
            if ($date -gt $activity) { $activity = $date }
        }
    }
    [pscustomobject]@{ Activity = $activity; BranchActivity = $branchActivity }
}

function Test-ReparsePath([string] $Path) {
    $cursor = Get-NormalizedPath $Path
    while ($cursor) {
        if ((Test-Path -LiteralPath $cursor) -and ((Get-Item -LiteralPath $cursor -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $true }
        $cursor = [IO.Path]::GetDirectoryName($cursor)
    }
    $false
}

function Get-WorktreeInspection($Repository, $Worktree, [object[]] $Worktrees) {
    $path = $Worktree.Path
    if (-not (Test-Path -LiteralPath $path -PathType Container)) { return [pscustomobject]@{ Problem = 'MissingDirectory' } }
    if (Test-ReparsePath $path) { return [pscustomobject]@{ Problem = 'ReparsePath' } }
    if (@($Worktrees | Where-Object { -not (Test-EqualPath $_.Path $path) -and (Test-PathWithin $_.Path $path) }).Count) {
        return [pscustomobject]@{ Problem = 'NestedWorktree' }
    }
    if (-not (Test-EqualPath (Invoke-RepositoryGit $Repository @('rev-parse', '--show-toplevel') $path) $path)) {
        return [pscustomobject]@{ Problem = 'UnexpectedRoot' }
    }
    if (-not (Test-EqualPath (Invoke-RepositoryGit $Repository @('rev-parse', '--path-format=absolute', '--git-common-dir') $path) $Repository.CommonDir)) {
        return [pscustomobject]@{ Problem = 'DifferentRepository' }
    }
    foreach ($state in @('MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer', 'BISECT_LOG', 'index.lock')) {
        if (Test-Path -LiteralPath (Invoke-RepositoryGit $Repository @('rev-parse', '--path-format=absolute', '--git-path', $state) $path)) {
            return [pscustomobject]@{ Problem = 'GitOperation' }
        }
    }
    $entries = (Invoke-RepositoryGit $Repository @('ls-files', '-v', '-z') $path).Split([char]0)
    if (@($entries | Where-Object { $_ -cmatch '^[a-zS] ' }).Count) { return [pscustomobject]@{ Problem = 'HiddenIndexEntries' } }
    $activity = Get-RepositoryActivity $Repository $Worktree.Head $Worktree.Branch $path
    [pscustomobject]@{
        Problem = ''
        HasChanges = [bool](Invoke-RepositoryGit $Repository @('status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignore-submodules=none') $path)
        Activity = $activity.Activity
        BranchActivity = $activity.BranchActivity
    }
}

function Get-ContentInspection($Repository, [string] $Path) {
    if ((Invoke-RepositoryGit $Repository @('ls-files', '--stage') $Path) -match '(?m)^160000 ') {
        return [pscustomobject]@{ Problem = 'Submodules'; IgnoredFiles = @() }
    }
    $directories = [Collections.Generic.Stack[string]]::new()
    $directories.Push($Path)
    while ($directories.Count) {
        $directory = $directories.Pop()
        foreach ($item in [IO.Directory]::EnumerateFileSystemEntries($directory)) {
            if ([IO.Path]::GetFileName($item) -eq '.git') {
                if (-not (Test-EqualPath $directory $Path)) { return [pscustomobject]@{ Problem = 'NestedRepository'; IgnoredFiles = @() } }
                continue
            }
            $attributes = [IO.File]::GetAttributes($item)
            if ($attributes -band [IO.FileAttributes]::ReparsePoint) { return [pscustomobject]@{ Problem = 'ReparseEntry'; IgnoredFiles = @() } }
            if ($attributes -band [IO.FileAttributes]::Directory) { $directories.Push($item) }
        }
    }
    $ignored = (Invoke-RepositoryGit $Repository @('ls-files', '--others', '--ignored', '--exclude-standard', '-z') $Path).Split([char]0)
    [pscustomobject]@{ Problem = ''; IgnoredFiles = $ignored }
}

function Test-SymbolicBranch($Repository, [string] $Branch) {
    $result = Invoke-NativeCommand git @('-C', $Repository.Root, 'symbolic-ref', '-q', "refs/heads/$Branch")
    if ($result.Code -notin 0, 1) { throw 'Não foi possível verificar a referência da branch.' }
    $result.Code -eq 0
}

function Remove-RepositoryWorktree($Repository, [string] $Path, [bool] $Force) {
    $arguments = @('worktree', 'remove')
    if ($Force) { $arguments += '--force' }
    Invoke-RepositoryGit $Repository ($arguments + @('--', $Path)) | Out-Null
}

function Remove-RepositoryBranch($Repository, [string] $Branch, [string] $ExpectedHead) {
    if (@(Get-RepositoryWorktrees $Repository | Where-Object { $_.Branch -ceq $Branch }).Count) { throw 'A branch voltou a ser usada em uma worktree.' }
    # O SHA esperado impede apagar commits que chegaram depois do relatório.
    Invoke-RepositoryGit $Repository @('update-ref', '--no-deref', '-d', "refs/heads/$Branch", $ExpectedHead) | Out-Null
}

function New-CleanupGitRepository([string] $Path, [string] $Remote, [string] $BaseBranch, [string] $GitHubRepository) {
    $repository = [pscustomobject]@{
        Root = (Get-NormalizedPath $Path); Remote = $Remote; BaseBranch = $BaseBranch
        GitHubRepository = $GitHubRepository; PullCache = @{}
        CommonDir = ''; PrimaryPath = ''; CurrentPath = ''; ManagedRoots = @(); DefaultWorktreeRoots = @()
    }
    $repository.Root = Get-NormalizedPath (Invoke-RepositoryGit $repository @('rev-parse', '--show-toplevel'))
    $repository.CommonDir = Get-NormalizedPath (Invoke-RepositoryGit $repository @('rev-parse', '--path-format=absolute', '--git-common-dir'))
    $repository.PrimaryPath = @(Get-RepositoryWorktrees $repository)[0].Path
    $current = Invoke-NativeCommand git @('-C', (Get-Location).Path, 'rev-parse', '--show-toplevel')
    if ($current.Code -eq 0) { $repository.CurrentPath = $current.Text }
    foreach ($homeDirectory in @($env:USERPROFILE, $env:HOME)) {
        if ($homeDirectory) { $repository.ManagedRoots += Join-Path $homeDirectory '.codex/worktrees' }
    }
    if ($env:CODEX_HOME) { $repository.ManagedRoots += Join-Path $env:CODEX_HOME 'worktrees' }
    $repository.DefaultWorktreeRoots = @('.claude/worktrees', 'apps/admin-frontend/.claude/worktrees', 'backend/.claude/worktrees') |
        ForEach-Object { Join-Path $repository.PrimaryPath $_ }
    if (-not $repository.GitHubRepository) {
        $url = Invoke-RepositoryGit $repository @('remote', 'get-url', $Remote)
        if ($url -match '^https://github\.com/([^/]+/[^/]+?)(?:\.git)?/?$' -or
            $url -match '^(?:git@github\.com:|ssh://git@github\.com/)([^/]+/[^/]+?)(?:\.git)?$') {
            $repository.GitHubRepository = $Matches[1]
        }
    }
    if ($repository.GitHubRepository -and $repository.GitHubRepository -notmatch '^[\w.-]+/[\w.-]+$') { throw 'Repositório GitHub inválido.' }
    $methods = @{
        GetWorktrees = { @(Get-RepositoryWorktrees $this) }
        GetBranches = { @(Get-RepositoryBranches $this) }
        GetVerifiedBaseHead = { Get-VerifiedBaseHead $this }
        GetIntegration = { param($Head, $Branch, $BaseHead) Get-CommitIntegration $this $Head $Branch $BaseHead }
        GetActivity = { param($Head, $Branch) Get-RepositoryActivity $this $Head $Branch '' }
        InspectWorktree = { param($Worktree, $Worktrees) Get-WorktreeInspection $this $Worktree $Worktrees }
        InspectContents = { param($Path) Get-ContentInspection $this $Path }
        IsSymbolicBranch = { param($Branch) Test-SymbolicBranch $this $Branch }
        GetBranchHead = { param($Branch) Invoke-RepositoryGit $this @('rev-parse', '--verify', "refs/heads/${Branch}^{commit}") }
        ClearCache = { $this.PullCache.Clear() }
        AcquireLock = { [IO.File]::Open((Join-Path $this.CommonDir 'worktree-cleanup.lock'), [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None) }
        RemoveWorktree = { param($Path, $Force) Remove-RepositoryWorktree $this $Path $Force }
        RemoveBranch = { param($Branch, $Head) Remove-RepositoryBranch $this $Branch $Head }
    }
    foreach ($name in $methods.Keys) { $repository | Add-Member -MemberType ScriptMethod -Name $name -Value $methods[$name] }
    $repository
}

Export-ModuleMember -Function New-CleanupGitRepository
