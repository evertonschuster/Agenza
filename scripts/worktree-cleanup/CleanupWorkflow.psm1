Set-StrictMode -Version Latest
Import-Module (Join-Path $PSScriptRoot 'CleanupRules.psm1')

function New-CleanupItem([string] $Kind, [string] $Target, [string] $Head, [string] $Branch) {
    [pscustomobject]@{
        Kind = $Kind; Target = $Target; Head = $Head; Branch = $Branch
        Eligible = $false; AgeDays = $null; BranchAgeDays = $null; HasPendingChanges = $null
        Integration = ''; Reason = ''
    }
}

function Set-ItemRetention($Item, $Repository, $Policy, [DateTimeOffset] $Activity, [string] $BaseHead) {
    $integration = $Repository.GetIntegration($Item.Head, $Item.Branch, $BaseHead)
    $decision = Get-RetentionDecision $Activity $integration $Policy ([DateTimeOffset]::UtcNow)
    $Item.AgeDays = $decision.AgeDays
    $Item.Reason = $decision.Reason
    if ($integration) { $Item.Integration = $integration.Evidence }
    $decision.Eligible
}

function Get-WorktreeDecision($Repository, $Policy, $Worktree, [object[]] $Worktrees, [string] $BaseHead) {
    $item = New-CleanupItem 'Worktree' $Worktree.Path $Worktree.Head $Worktree.Branch
    try {
        if (Test-ProtectedBranch $Worktree.Branch $Policy.BaseBranch) { $item.Reason = 'branch protegida'; return $item }
        $item.Reason = Get-WorktreeLocationBlock $Worktree $Policy
        if ($item.Reason) { return $item }

        $inspection = $Repository.InspectWorktree($Worktree, $Worktrees)
        $item.Reason = Get-InspectionBlock $inspection.Problem
        if ($item.Reason) { return $item }
        $item.HasPendingChanges = $inspection.HasChanges
        if ($Worktree.Branch) { $item.BranchAgeDays = [Math]::Floor(([DateTimeOffset]::UtcNow - $inspection.BranchActivity).TotalDays) }
        $item.Reason = Get-PendingChangesBlock $item.HasPendingChanges $Worktree.Branch $item.BranchAgeDays $Policy
        if ($item.Reason) { return $item }
        if (-not (Set-ItemRetention $item $Repository $Policy $inspection.Activity $BaseHead)) { return $item }

        $contents = $Repository.InspectContents($Worktree.Path)
        $item.Reason = Get-InspectionBlock $contents.Problem
        if ($item.Reason) { return $item }
        foreach ($file in $contents.IgnoredFiles) {
            if ($file -and -not (Test-DisposableIgnoredFile $file)) {
                $item.Reason = 'arquivos ignorados que precisam ser preservados'; return $item
            }
        }
        $item.Eligible = $true
        $item.Reason = if ($item.HasPendingChanges) { 'integrada; branch antiga; pendências serão descartadas' }
                       else { 'integrada e fora do prazo de retenção' }
    }
    catch { $item.Reason = "verificação incompleta: $($_.Exception.Message)" }
    $item
}

function Get-BranchDecision($Repository, $Policy, $Branch, [object[]] $Worktrees, [string] $BaseHead, [object[]] $RemovableWorktrees = @()) {
    $item = New-CleanupItem 'Branch' $Branch.Name $Branch.Head $Branch.Name
    try {
        if (Test-ProtectedBranch $Branch.Name $Policy.BaseBranch) { $item.Reason = 'branch protegida'; return $item }
        if ($Repository.IsSymbolicBranch($Branch.Name)) { $item.Reason = 'referência simbólica; revisar manualmente'; return $item }
        foreach ($worktree in @($Worktrees | Where-Object { $_.Branch -ceq $Branch.Name })) {
            if (-not @($RemovableWorktrees | Where-Object { Test-EqualPath $_.Target $worktree.Path }).Count) {
                $item.Reason = 'branch em uma worktree preservada'; return $item
            }
        }
        $activity = $Repository.GetActivity($Branch.Head, $Branch.Name)
        if (-not (Set-ItemRetention $item $Repository $Policy $activity.Activity $BaseHead)) { return $item }
        $item.Eligible = $true
        $item.Reason = 'integrada e fora do prazo de retenção'
    }
    catch { $item.Reason = "verificação incompleta: $($_.Exception.Message)" }
    $item
}

function Get-CleanupPlan($Repository, $Policy) {
    $baseHead = $Repository.GetVerifiedBaseHead()
    $worktrees = @($Repository.GetWorktrees())
    $worktreeItems = @(foreach ($worktree in $worktrees) {
        Get-WorktreeDecision $Repository $Policy $worktree $worktrees $baseHead
    })
    $worktreeItems
    $removable = @($worktreeItems | Where-Object Eligible)
    foreach ($branch in @($Repository.GetBranches())) {
        Get-BranchDecision $Repository $Policy $branch $worktrees $baseHead -RemovableWorktrees $removable
    }
}

function Get-UnchangedWorktree($Item, [object[]] $Worktrees) {
    $registered = @($Worktrees | Where-Object { Test-EqualPath $_.Path $Item.Target })
    if ($registered.Count -ne 1 -or $registered[0].Head -ne $Item.Head -or $registered[0].Branch -cne $Item.Branch) {
        throw 'O checkout mudou após o relatório; gere uma nova análise.'
    }
    $registered[0]
}

function Invoke-WorktreeRemoval($Repository, $Policy, $Item, [string] $BaseHead) {
    $worktrees = @($Repository.GetWorktrees())
    $worktree = Get-UnchangedWorktree $Item $worktrees
    $decision = Get-WorktreeDecision $Repository $Policy $worktree $worktrees $BaseHead
    if (-not $decision.Eligible) { return [pscustomobject]@{ Target = $Item.Target; Removed = $false; Reason = $decision.Reason } }

    $latest = @($Repository.GetWorktrees())
    $worktree = Get-UnchangedWorktree $Item $latest
    $inspection = $Repository.InspectWorktree($worktree, $latest)
    $block = Get-InspectionBlock $inspection.Problem
    if ($block) { return [pscustomobject]@{ Target = $Item.Target; Removed = $false; Reason = $block } }
    $branchAge = if ($worktree.Branch) { [Math]::Floor(([DateTimeOffset]::UtcNow - $inspection.BranchActivity).TotalDays) } else { $null }
    $block = Get-PendingChangesBlock $inspection.HasChanges $worktree.Branch $branchAge $Policy
    if ($block) { throw 'A branch com pendências teve atividade recente; gere uma nova análise.' }
    $null = Get-UnchangedWorktree $Item @($Repository.GetWorktrees())
    $Repository.RemoveWorktree($Item.Target, $inspection.HasChanges)
    [pscustomobject]@{ Target = $Item.Target; Removed = $true; Reason = '' }
}

function Invoke-BranchRemoval($Repository, $Policy, $Item, [string] $BaseHead) {
    $head = $Repository.GetBranchHead($Item.Branch)
    if ($head -ne $Item.Head) { throw 'A branch mudou após o relatório; gere uma nova análise.' }
    $branch = [pscustomobject]@{ Name = $Item.Branch; Head = $head }
    $decision = Get-BranchDecision $Repository $Policy $branch @($Repository.GetWorktrees()) $BaseHead
    if (-not $decision.Eligible) { return [pscustomobject]@{ Target = $Item.Target; Removed = $false; Reason = $decision.Reason } }
    $Repository.RemoveBranch($Item.Branch, $Item.Head)
    [pscustomobject]@{ Target = $Item.Target; Removed = $true; Reason = '' }
}

function Invoke-CleanupPlan($Repository, $Policy, [object[]] $Candidates) {
    $lock = $Repository.AcquireLock()
    try {
        foreach ($item in $Candidates) {
            $Repository.ClearCache()
            $baseHead = $Repository.GetVerifiedBaseHead()
            switch ($item.Kind) {
                'Worktree' { Invoke-WorktreeRemoval $Repository $Policy $item $baseHead }
                'Branch' { Invoke-BranchRemoval $Repository $Policy $item $baseHead }
                default { throw "Tipo de item desconhecido: $($item.Kind)" }
            }
        }
    }
    finally { $lock.Dispose() }
}

Export-ModuleMember -Function Get-CleanupPlan, Invoke-CleanupPlan
