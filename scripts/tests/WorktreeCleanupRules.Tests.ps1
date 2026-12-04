#Requires -Version 7.0
[CmdletBinding()]
param([string] $ModuleRoot = (Join-Path (Split-Path $PSScriptRoot -Parent) 'worktree-cleanup'))

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $ModuleRoot 'CleanupRules.psm1') -Force

function Assert($Condition, [string] $Message) {
    if (-not $Condition) { throw $Message }
}

$policy = [pscustomobject]@{ BaseBranch = 'main'; MergedAfterDays = 7; PendingAfterDays = 7; StaleAfterDays = 30 }
$now = [DateTimeOffset] '2026-12-04T12:00:00Z'
$integration = [pscustomobject]@{ Evidence = 'integrada'; MergedAt = $null }

Assert (-not (Get-PendingChangesBlock $true 'feature/test' 7 $policy)) 'Sete dias completos devem permitir pendências.'
Assert ([bool](Get-PendingChangesBlock $true 'feature/test' 6 $policy)) 'Seis dias devem preservar pendências.'
Assert ([bool](Get-PendingChangesBlock $true '' $null $policy)) 'Checkout sem branch deve preservar pendências.'
Assert (-not (Get-PendingChangesBlock $false 'feature/test' 0 $policy)) 'Worktree limpa não depende da idade para pendências.'

$decision = Get-RetentionDecision $now.AddDays(-7) $integration $policy $now
Assert $decision.Eligible 'Sete dias completos devem encerrar a retenção.'
$decision = Get-RetentionDecision $now.AddDays(-7).AddSeconds(1) $integration $policy $now
Assert (-not $decision.Eligible) 'Retenção não pode terminar um segundo antes do prazo.'
$decision = Get-RetentionDecision $now.AddDays(-40) $null $policy $now
Assert (-not $decision.Eligible -and $decision.Reason -match 'somente revisão') 'Idade não deve substituir integração.'
$recentMerge = [pscustomobject]@{ Evidence = 'PR integrado'; MergedAt = $now.AddDays(-1) }
$decision = Get-RetentionDecision $now.AddDays(-40) $recentMerge $policy $now
Assert (-not $decision.Eligible -and $decision.AgeDays -eq 1) 'Merge recente deve reiniciar a retenção.'

Assert (Test-ProtectedBranch 'main' 'main') 'Main deve ser protegida.'
Assert (Test-ProtectedBranch 'release/v1' 'main') 'Release deve ser protegida.'
Assert (Test-ProtectedBranch 'trunk' 'trunk') 'Base configurada deve ser protegida.'
Assert (-not (Test-ProtectedBranch 'feature/main' 'main')) 'Nome parecido não deve proteger uma branch de trabalho.'
$root = Join-Path ([IO.Path]::GetTempPath()) 'cleanup-rules'
Assert (Test-PathWithin (Join-Path $root 'task') $root) 'Uma pasta filha deve pertencer à raiz.'
Assert (-not (Test-PathWithin ($root + '-other') $root)) 'Prefixo semelhante não deve passar pela raiz permitida.'
Assert (Test-DisposableIgnoredFile 'apps/admin-frontend/node_modules/package/index.js') 'Dependência ignorada deve ser descartável.'
Assert (-not (Test-DisposableIgnoredFile '.env')) 'Configuração ignorada deve ser preservada.'

foreach ($moduleName in @('CleanupRules', 'CleanupWorkflow')) {
    $path = Join-Path $ModuleRoot "$moduleName.psm1"
    $tokens = $null
    $errors = $null
    $ast = [Management.Automation.Language.Parser]::ParseFile($path, [ref]$tokens, [ref]$errors)
    Assert (-not $errors) "Erro de sintaxe em $moduleName."
    $variables = $ast.FindAll({ param($node) $node -is [Management.Automation.Language.VariableExpressionAst] }, $true)
    Assert (-not @($variables | Where-Object { $_.VariablePath.UserPath -match '^(script|global):' }).Count) "$moduleName não deve depender de estado global."
    $commands = $ast.FindAll({ param($node) $node -is [Management.Automation.Language.CommandAst] }, $true)
    $forbidden = @('git', 'gh', 'Invoke-NativeCommand', 'Write-Host', 'Read-Host', 'Get-Content', 'Test-Path', 'Remove-Item')
    Assert (-not @($commands | Where-Object { $_.GetCommandName() -in $forbidden }).Count) "$moduleName não deve executar infraestrutura ou terminal."
    $types = $ast.FindAll({ param($node) $node -is [Management.Automation.Language.TypeExpressionAst] }, $true)
    $externalTypes = @($types | Where-Object { $_.TypeName.FullName -match '^(?:System\.)?(?:IO\.(?!Path$)|Console$|Diagnostics\.Process)' })
    Assert (-not $externalTypes.Count) "$moduleName não deve acessar disco, console ou processos diretamente."
    if ($moduleName -eq 'CleanupRules') {
        Assert (-not @($commands | Where-Object { $_.GetCommandName() -eq 'Import-Module' }).Count) 'As regras não devem importar adaptadores.'
    }
    else {
        $modules = $ast.FindAll({ param($node)
            $node -is [Management.Automation.Language.StringConstantExpressionAst] -and $node.Value.EndsWith('.psm1')
        }, $true)
        Assert (-not @($modules | Where-Object Value -ne 'CleanupRules.psm1').Count) 'O fluxo deve depender apenas das regras e do repositório recebido.'
    }
}

Import-Module (Join-Path $ModuleRoot 'CleanupWorkflow.psm1') -Force
$lock = [pscustomobject]@{ Disposed = $false }
$lock | Add-Member -MemberType ScriptMethod -Name Dispose -Value { $this.Disposed = $true }
$repository = [pscustomobject]@{ Removed = @(); Lock = $lock }
$methods = @{
    GetVerifiedBaseHead = { 'base' }
    GetWorktrees = { @() }
    GetBranches = { [pscustomobject]@{ Name = 'feature/test'; Head = 'tip' } }
    IsSymbolicBranch = { param($Branch) $false }
    GetActivity = { param($Head, $Branch) [pscustomobject]@{ Activity = [DateTimeOffset]::UtcNow.AddDays(-20) } }
    GetIntegration = { param($Head, $Branch, $BaseHead) [pscustomobject]@{ Evidence = 'integrada'; MergedAt = $null } }
    GetBranchHead = { param($Branch) 'tip' }
    ClearCache = { }
    AcquireLock = { $this.Lock }
    RemoveBranch = { param($Branch, $Head) $this.Removed += [pscustomobject]@{ Branch = $Branch; Head = $Head } }
}
foreach ($name in $methods.Keys) { $repository | Add-Member -MemberType ScriptMethod -Name $name -Value $methods[$name] }
$plan = @(Get-CleanupPlan -Repository $repository -Policy $policy)
Assert ($plan.Count -eq 1 -and $plan[0].Eligible) 'O fluxo deve planejar usando o repositório recebido.'
$results = @(Invoke-CleanupPlan -Repository $repository -Policy $policy -Candidates $plan)
Assert ($results.Count -eq 1 -and $results[0].Removed) 'O fluxo deve remover pelo repositório recebido.'
Assert ($repository.Removed.Count -eq 1 -and $repository.Removed[0].Head -eq 'tip') 'O adaptador deve receber o SHA esperado.'
Assert $lock.Disposed 'O fluxo deve liberar o lock.'
Write-Host 'PASSOU: regras puras, direção das dependências e execução com repositório substituível.'
