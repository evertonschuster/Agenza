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
$moduleRoot = Join-Path $PSScriptRoot 'worktree-cleanup'
Import-Module (Join-Path $moduleRoot 'GitRepository.psm1') -Force
Import-Module (Join-Path $moduleRoot 'CleanupWorkflow.psm1') -Force
Import-Module (Join-Path $moduleRoot 'CleanupConsole.psm1') -Force

$repository = New-CleanupGitRepository -Path $RepositoryPath -Remote $Remote -BaseBranch $BaseBranch -GitHubRepository $GitHubRepository
$policy = [pscustomobject]@{
    BaseBranch = $BaseBranch
    MergedAfterDays = $MergedAfterDays
    PendingAfterDays = $PendingAfterDays
    StaleAfterDays = $StaleAfterDays
    AllowedRoots = @($repository.DefaultWorktreeRoots) + $AllowedRoot
    ProtectedCheckouts = @($repository.PrimaryPath, $repository.CurrentPath, (Split-Path $PSScriptRoot -Parent)) | Where-Object { $_ }
    ProtectedPaths = $ProtectedPath
    ManagedRoots = @($repository.ManagedRoots) + $ManagedRoot
}

Write-Host 'Analisando worktrees e branches locais...'
$plan = @(Get-CleanupPlan -Repository $repository -Policy $policy)
Show-CleanupReport -Plan $plan -PrimaryPath $repository.PrimaryPath
$candidates = @($plan | Where-Object Eligible)
if (-not $candidates.Count) { Write-Host 'Nenhum item elegível para exclusão.'; return }
if (-not (Confirm-CleanupPlan -Candidates $candidates)) { Write-Host 'Limpeza cancelada.'; return }

$removed = 0
Invoke-CleanupPlan -Repository $repository -Policy $policy -Candidates $candidates | ForEach-Object {
    Show-CleanupResult $_
    if ($_.Removed) { $removed++ }
}
Write-Host "Limpeza concluída: $removed item(ns) removido(s)."
