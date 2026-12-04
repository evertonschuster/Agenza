Set-StrictMode -Version Latest
Import-Module (Join-Path $PSScriptRoot 'CleanupRules.psm1')

function Show-CleanupReport([object[]] $Plan, [string] $PrimaryPath) {
    Write-Host "Checkout principal: $PrimaryPath"
    $Plan | Select-Object @{ Name = 'Tipo'; Expression = { $_.Kind } },
        @{ Name = 'Alvo'; Expression = {
            if ($_.Kind -eq 'Worktree' -and (Test-PathWithin $_.Target $PrimaryPath)) { [IO.Path]::GetRelativePath($PrimaryPath, $_.Target) }
            else { $_.Target }
        } },
        @{ Name = 'Ação'; Expression = { if ($_.Eligible) { 'Excluir' } else { 'Preservar' } } },
        @{ Name = 'Motivo'; Expression = { $_.Reason } } |
        Format-Table -AutoSize -Wrap | Out-String -Width 200 | Write-Host
}

function Confirm-CleanupPlan([object[]] $Candidates) {
    $worktrees = @($Candidates | Where-Object Kind -eq 'Worktree').Count
    $branches = @($Candidates | Where-Object Kind -eq 'Branch').Count
    Write-Host "Excluir: $worktrees worktree(s) e $branches branch(es) locais. Sem backup; pendências elegíveis serão descartadas."
    Write-Host 'Feche as sessões e editores que utilizam esses caminhos.'
    Write-Host 'Enter ou Y confirma a exclusão de todos os itens marcados; outra resposta cancela: ' -NoNewline
    $answer = [Console]::ReadLine()
    $null -ne $answer -and ($answer -eq '' -or $answer -ieq 'Y')
}

function Show-CleanupResult($Result) {
    if ($Result.Removed) { Write-Host "Removida: $($Result.Target)" }
    else { Write-Host "Preservada: $($Result.Target) — $($Result.Reason)" }
}

Export-ModuleMember -Function Show-CleanupReport, Confirm-CleanupPlan, Show-CleanupResult
