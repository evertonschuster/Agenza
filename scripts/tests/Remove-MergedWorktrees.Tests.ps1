#Requires -Version 7.0
[CmdletBinding()]
param(
    [string] $ScriptPath = (Join-Path (Split-Path $PSScriptRoot -Parent) 'Remove-MergedWorktrees.ps1'),
    [string] $TestName = '*'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$ScriptPath = (Resolve-Path -LiteralPath $ScriptPath).Path
$testRoot = Join-Path ([IO.Path]::GetTempPath()) ("agenza limpeza João's-" + [Guid]::NewGuid().ToString('N'))
[IO.Directory]::CreateDirectory($testRoot) | Out-Null
$failures = [Collections.Generic.List[string]]::new()
$global:cleanupTestPulls = @()
$global:cleanupTestGhCode = 0

function global:gh {
    $global:LASTEXITCODE = $global:cleanupTestGhCode
    ConvertTo-Json -InputObject @(@($global:cleanupTestPulls)) -Depth 6 -Compress
}

function Assert($Condition, [string] $Message) {
    if (-not $Condition) { throw $Message }
}

function Test-Git([string] $At, [string[]] $Arguments) {
    $output = @(& git -C $At -c core.longpaths=true -c commit.gpgsign=false -c core.hooksPath=/dev/null @Arguments 2>&1)
    if ($LASTEXITCODE -ne 0) { throw ($output -join "`n") }
    $output -join "`n"
}

function New-Fixture([switch] $Merged, [int] $BranchAgeDays = 0) {
    $directory = Join-Path $testRoot ([Guid]::NewGuid().ToString('N'))
    $repo = Join-Path $directory 'repo'
    $remotePath = Join-Path $directory 'remote.git'
    [IO.Directory]::CreateDirectory($repo) | Out-Null
    Test-Git $repo @('init', '--initial-branch=main') | Out-Null
    Test-Git $repo @('config', 'user.name', 'Cleanup test') | Out-Null
    Test-Git $repo @('config', 'user.email', 'cleanup@example.invalid') | Out-Null
    Test-Git $repo @('config', 'core.longpaths', 'true') | Out-Null
    Set-Content -LiteralPath (Join-Path $repo 'tracked.txt') -Value 'base'
    Set-Content -LiteralPath (Join-Path $repo '.gitignore') -Value @('.env', 'bin/', 'node_modules/')
    Test-Git $repo @('add', '.') | Out-Null
    Test-Git $repo @('commit', '-m', 'base') | Out-Null
    Test-Git $repo @('init', '--bare', $remotePath) | Out-Null
    Test-Git $repo @('remote', 'add', 'origin', $remotePath) | Out-Null
    Test-Git $repo @('push', '-u', 'origin', 'main') | Out-Null
    $worktree = Join-Path $repo '.claude/worktrees/feature com espaços'
    Test-Git $repo @('worktree', 'add', '-b', 'feature/test', $worktree) | Out-Null
    Set-Content -LiteralPath (Join-Path $worktree 'feature.txt') -Value 'feature'
    Test-Git $worktree @('add', '.') | Out-Null
    $previousDate = $env:GIT_COMMITTER_DATE
    try {
        if ($BranchAgeDays) { $env:GIT_COMMITTER_DATE = [DateTimeOffset]::UtcNow.AddDays(-$BranchAgeDays).ToString('o') }
        Test-Git $worktree @('commit', '-m', 'feature') | Out-Null
    }
    finally { $env:GIT_COMMITTER_DATE = $previousDate }
    if ($Merged) {
        Test-Git $repo @('merge', '--ff-only', 'feature/test') | Out-Null
        Test-Git $repo @('push', 'origin', 'main') | Out-Null
    }
    if ($BranchAgeDays) { Test-Git $repo @('reflog', 'expire', '--expire=all', '--all') | Out-Null }
    [pscustomobject]@{ Repo = $repo; Remote = $remotePath; Worktree = $worktree }
}

function Plan($Fixture, [hashtable] $Options = @{}) {
    $parameters = @{ RepositoryPath = $Fixture.Repo; AsJson = $true; MergedAfterDays = 0 }
    foreach ($key in $Options.Keys) { $parameters[$key] = $Options[$key] }
    @(& $ScriptPath @parameters | ConvertFrom-Json)
}

function WorktreeRow($Rows, $Fixture) {
    @($Rows | Where-Object { $_.Kind -eq 'Worktree' -and $_.Target -eq $Fixture.Worktree })[0]
}

function Test-Case([string] $Name, [scriptblock] $Body) {
    if ($Name -notlike $TestName) { return }
    $global:cleanupTestPulls = @()
    $global:cleanupTestGhCode = 0
    try { & $Body; Write-Host "PASSOU: $Name" }
    catch {
        $failures.Add("${Name}: $($_.Exception.Message)")
        Write-Host "FALHOU: $Name — $_"
        Write-Host $_.ScriptStackTrace
    }
}

try {
    Test-Case 'relatório não altera worktrees, branches ou refs de backup' {
        $f = New-Fixture -Merged
        $before = Test-Git $f.Repo @('show-ref')
        $row = WorktreeRow (Plan $f) $f
        Assert $row.Eligible 'Deveria identificar a candidata integrada.'
        Assert (Test-Path -LiteralPath $f.Worktree) 'O relatório removeu uma pasta.'
        Assert ((Test-Git $f.Repo @('show-ref')) -eq $before) 'O relatório alterou refs.'
        Assert (-not (Test-Path -LiteralPath (Join-Path $f.Repo '.git/worktree-cleanup'))) 'O relatório gravou backups.'
        $row = WorktreeRow (Plan $f @{ MergedAfterDays = 7 }) $f
        Assert (-not $row.Eligible) 'O prazo de retenção deveria preservar a worktree recente.'
    }
    Test-Case 'WhatIf não remove nem cria backup' {
        $f = New-Fixture -Merged
        $row = WorktreeRow (Plan $f @{ Apply = $true; ConfirmInactive = $true; WorktreePath = @($f.Worktree); WhatIf = $true }) $f
        Assert ($row.Action -eq 'Simulada') 'Deveria simular.'
        Assert (Test-Path -LiteralPath $f.Worktree) 'WhatIf removeu a pasta.'
        Assert (-not (Test-Path -LiteralPath (Join-Path $f.Repo '.git/worktree-cleanup'))) 'WhatIf criou backup.'
    }
    Test-Case 'aplicação exige seleção e declaração de inatividade' {
        $f = New-Fixture -Merged
        $threw = $false
        try { Plan $f @{ Apply = $true } | Out-Null } catch { $threw = $true }
        Assert $threw 'Aplicação sem seleção deveria falhar.'
        $threw = $false
        try { Plan $f @{ Apply = $true; WorktreePath = @($f.Worktree) } | Out-Null } catch { $threw = $true }
        Assert $threw 'Aplicação sem declaração de inatividade deveria falhar.'
    }
    Test-Case 'alterações locais, arquivos novos e ignorados desconhecidos bloqueiam' {
        $f = New-Fixture -Merged
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'não perder'
        Assert (-not (WorktreeRow (Plan $f) $f).Eligible) 'Alteração rastreada não foi preservada.'
        Test-Git $f.Worktree @('restore', 'tracked.txt') | Out-Null
        Set-Content -LiteralPath (Join-Path $f.Worktree 'novo.txt') -Value 'não perder'
        Assert (-not (WorktreeRow (Plan $f) $f).Eligible) 'Arquivo novo não foi preservado.'
        Remove-Item -LiteralPath (Join-Path $f.Worktree 'novo.txt')
        Set-Content -LiteralPath (Join-Path $f.Worktree '.env') -Value 'não perder'
        Assert ((WorktreeRow (Plan $f) $f).Reason -match 'ignorados') 'Arquivo ignorado desconhecido não foi preservado.'
    }
    Test-Case 'worktree bloqueada, operação em andamento e proteção explícita bloqueiam' {
        $f = New-Fixture -Merged
        Test-Git $f.Repo @('worktree', 'lock', $f.Worktree) | Out-Null
        Assert (-not (WorktreeRow (Plan $f) $f).Eligible) 'Worktree bloqueada não foi preservada.'
        Test-Git $f.Repo @('worktree', 'unlock', $f.Worktree) | Out-Null
        $state = Test-Git $f.Worktree @('rev-parse', '--path-format=absolute', '--git-path', 'rebase-merge')
        [IO.Directory]::CreateDirectory($state) | Out-Null
        Assert ((WorktreeRow (Plan $f) $f).Reason -match 'andamento') 'Rebase não foi preservado.'
        Remove-Item -LiteralPath $state
        Assert (-not (WorktreeRow (Plan $f @{ ProtectedPath = @($f.Worktree) }) $f).Eligible) 'Proteção explícita foi ignorada.'
        Assert (-not (WorktreeRow (Plan $f @{ ManagedRoot = @((Split-Path $f.Worktree -Parent)) }) $f).Eligible) 'Raiz gerenciada foi ignorada.'
        Push-Location -LiteralPath $f.Worktree
        try { Assert (-not (WorktreeRow (Plan $f) $f).Eligible) 'Checkout atual não foi preservado.' }
        finally { Pop-Location }
    }
    Test-Case 'branch antiga não integrada permanece somente para revisão' {
        $f = New-Fixture
        $previousDate = $env:GIT_COMMITTER_DATE
        try {
            $env:GIT_COMMITTER_DATE = '2000-01-01T00:00:00Z'
            Test-Git $f.Worktree @('commit', '--amend', '--no-edit', '--date=2000-01-01T00:00:00Z') | Out-Null
        }
        finally { $env:GIT_COMMITTER_DATE = $previousDate }
        Test-Git $f.Repo @('reflog', 'expire', '--expire=all', '--all') | Out-Null
        $row = WorktreeRow (Plan $f) $f
        Assert (-not $row.Eligible) 'Trabalho não integrado não pode ser removido.'
        Assert ($row.Reason -match 'antiga sem integração') 'Deveria sinalizar trabalho antigo somente para revisão.'
    }
    Test-Case 'referência simbólica de branch não permite remover a main' {
        $f = New-Fixture -Merged
        Test-Git $f.Repo @('symbolic-ref', 'refs/heads/feature/alias', 'refs/heads/main') | Out-Null
        $rows = Plan $f @{ Apply = $true; ConfirmInactive = $true; BranchName = @('feature/alias'); Confirm = $false }
        $alias = @($rows | Where-Object { $_.Kind -eq 'Branch' -and $_.Target -eq 'feature/alias' })[0]
        Assert (-not $alias.Eligible) 'Referência simbólica deveria ser preservada.'
        Assert ((Test-Git $f.Repo @('rev-parse', 'main')) -ne '') 'Main deveria continuar existindo.'
    }
    Test-Case 'backup recuperável precede remoção da worktree e branch selecionadas' {
        $f = New-Fixture -Merged
        [IO.Directory]::CreateDirectory((Join-Path $f.Worktree 'bin')) | Out-Null
        Set-Content -LiteralPath (Join-Path $f.Worktree 'bin/disposable.dll') -Value 'build'
        $head = Test-Git $f.Worktree @('rev-parse', 'HEAD')
        $rows = Plan $f @{ Apply = $true; ConfirmInactive = $true; WorktreePath = @($f.Worktree); BranchName = @('feature/test'); Confirm = $false }
        Assert (-not (Test-Path -LiteralPath $f.Worktree)) 'Worktree não removida.'
        Assert (@($rows | Where-Object Action -eq 'Removida').Count -eq 2) 'Worktree e branch deveriam ser removidas.'
        Assert (-not (Test-Git $f.Repo @('branch', '--list', 'feature/test'))) 'Branch não removida.'
        $bundles = @(Get-ChildItem -LiteralPath (Join-Path $f.Repo '.git/worktree-cleanup') -Recurse -Filter '*.bundle')
        Assert ($bundles.Count -eq 2) 'Faltam backups.'
        $restore = Join-Path (Split-Path $f.Repo -Parent) 'restore'
        Test-Git $f.Repo @('clone', $bundles[0].FullName, $restore) | Out-Null
        $backupRef = ((Test-Git $f.Repo @('bundle', 'list-heads', $bundles[0].FullName)) -split '\s+')[1]
        Test-Git $restore @('fetch', $bundles[0].FullName, "${backupRef}:refs/heads/recovered") | Out-Null
        $refs = Test-Git $restore @('show-ref')
        Assert ($refs.Contains($head)) 'O bundle não recuperou o commit.'
        Assert (Test-Path -LiteralPath (Join-Path $f.Repo 'tracked.txt')) 'Checkout principal foi alterado.'
    }
    Test-Case 'repo Git aninhado em cache ignorado impede remoção' {
        $f = New-Fixture -Merged
        $nested = Join-Path $f.Worktree 'node_modules/nested'
        [IO.Directory]::CreateDirectory($nested) | Out-Null
        Test-Git $nested @('init') | Out-Null
        Assert ((WorktreeRow (Plan $f) $f).Reason -match 'aninhado') 'Repositório aninhado não foi protegido.'
    }
    Test-Case 'branch com sete dias permite remover pendências e recuperá-las com staging' {
        $f = New-Fixture -Merged -BranchAgeDays 7
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'staged'
        Test-Git $f.Worktree @('add', 'tracked.txt') | Out-Null
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'unstaged'
        Remove-Item -LiteralPath (Join-Path $f.Worktree 'feature.txt')
        [IO.File]::WriteAllBytes((Join-Path $f.Worktree 'binary.bin'), [byte[]]@(0, 1, 2, 255))
        Test-Git $f.Worktree @('add', 'binary.bin') | Out-Null
        [IO.File]::WriteAllBytes((Join-Path $f.Worktree 'binary.bin'), [byte[]]@(0, 9, 8, 255))
        Set-Content -LiteralPath (Join-Path $f.Worktree "novo João's.txt") -Value 'arquivo novo'
        $status = Test-Git $f.Worktree @('status', '--porcelain=v1', '-z')
        $staged = Test-Git $f.Worktree @('diff', '--cached', '--binary')
        $unstaged = Test-Git $f.Worktree @('diff', '--binary')
        $head = Test-Git $f.Worktree @('rev-parse', 'HEAD')
        $row = WorktreeRow (Plan $f) $f
        Assert ($row.Eligible -and $row.HasPendingChanges -and $row.BranchAgeDays -ge 7) "Pendências antigas deveriam ser candidatas: $($row.Reason)"
        Plan $f @{ Apply = $true; ConfirmInactive = $true; WorktreePath = @($f.Worktree); WhatIf = $true } | Out-Null
        Assert ((Test-Git $f.Worktree @('status', '--porcelain=v1', '-z')) -eq $status) 'A simulação alterou pendências.'
        Assert (-not (Test-Path -LiteralPath (Join-Path $f.Repo '.git/worktree-cleanup'))) 'A simulação criou backup.'
        $rows = Plan $f @{ Apply = $true; ConfirmInactive = $true; WorktreePath = @($f.Worktree); Confirm = $false }
        Assert (-not (Test-Path -LiteralPath $f.Worktree)) 'A worktree antiga deveria ser removida.'
        Assert (@($rows | Where-Object Action -eq 'Removida').Count -eq 1) 'Somente a worktree selecionada deveria ser removida.'
        $journal = @(Get-ChildItem -LiteralPath (Join-Path $f.Repo '.git/worktree-cleanup') -Recurse -Filter 'actions.jsonl')[0]
        $backup = @(Get-Content -LiteralPath $journal.FullName | ConvertFrom-Json | Where-Object Status -eq 'backup')[0].Backup
        Assert $backup.HasPendingChanges 'O registro deveria identificar um backup de pendências.'
        $restore = Join-Path (Split-Path $f.Repo -Parent) 'restore-pending'
        Test-Git $f.Repo @('init', $restore) | Out-Null
        Test-Git $restore @('fetch', $backup.Bundle, "$($backup.Ref):refs/worktree-cleanup/recovered") | Out-Null
        Test-Git $restore @('switch', '-c', 'recovered', $head) | Out-Null
        Test-Git $restore @('stash', 'apply', '--index', 'refs/worktree-cleanup/recovered') | Out-Null
        Assert ((Test-Git $restore @('status', '--porcelain=v1', '-z')) -eq $status) 'O status recuperado diverge.'
        Assert ((Test-Git $restore @('diff', '--cached', '--binary')) -eq $staged) 'O staging não foi recuperado.'
        Assert ((Test-Git $restore @('diff', '--binary')) -eq $unstaged) 'As alterações fora do staging não foram recuperadas.'
        Assert ((Get-Content -LiteralPath (Join-Path $restore "novo João's.txt")) -eq 'arquivo novo') 'O arquivo novo não foi recuperado.'
        Assert ([Convert]::ToHexString([IO.File]::ReadAllBytes((Join-Path $restore 'binary.bin'))) -eq '000908FF') 'O binário não foi recuperado.'
    }
    Test-Case 'movimentação recente da branch bloqueia pendências mesmo com commit antigo' {
        $f = New-Fixture -Merged -BranchAgeDays 8
        $head = Test-Git $f.Worktree @('rev-parse', 'HEAD')
        Test-Git $f.Repo @('update-ref', '--create-reflog', 'refs/heads/feature/test', 'HEAD^') | Out-Null
        Test-Git $f.Repo @('update-ref', 'refs/heads/feature/test', $head) | Out-Null
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'pendente'
        $row = WorktreeRow (Plan $f) $f
        Assert (-not $row.Eligible) "O reflog recente deveria bloquear a exceção: $($row.Reason)"
    }
    Test-Case 'pendências antigas não dispensam integração nem proteção de arquivos ignorados' {
        $f = New-Fixture -BranchAgeDays 8
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'pendente'
        Assert (-not (WorktreeRow (Plan $f) $f).Eligible) 'A exceção não deveria dispensar integração.'
        $f = New-Fixture -Merged -BranchAgeDays 8
        Set-Content -LiteralPath (Join-Path $f.Worktree '.env') -Value 'preservar'
        Assert ((WorktreeRow (Plan $f) $f).Reason -match 'ignorados') 'Arquivos ignorados desconhecidos deveriam continuar protegidos.'
        Test-Git $f.Worktree @('switch', '--detach') | Out-Null
        Remove-Item -LiteralPath (Join-Path $f.Worktree '.env')
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'pendente'
        Assert (-not (WorktreeRow (Plan $f) $f).Eligible) 'Checkout sem branch não deveria usar a exceção.'
    }
    Test-Case 'falha ao verificar backup preserva a worktree e suas pendências' {
        $f = New-Fixture -Merged -BranchAgeDays 8
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'preservar'
        $global:cleanupGitExecutable = (Get-Command git -CommandType Application | Select-Object -First 1).Source
        function global:git {
            if ($args -contains 'bundle' -and $args -contains 'verify') { $global:LASTEXITCODE = 1; return }
            & $global:cleanupGitExecutable @args
        }
        $threw = $false
        try { Plan $f @{ Apply = $true; ConfirmInactive = $true; WorktreePath = @($f.Worktree); Confirm = $false } | Out-Null }
        catch { $threw = $true }
        finally { Remove-Item Function:\git; Remove-Variable cleanupGitExecutable -Scope Global }
        Assert $threw 'A falha do backup deveria interromper a remoção.'
        Assert ((Get-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt')) -eq 'preservar') 'A pendência foi perdida.'
    }
    Test-Case 'pendência oculta por assume-unchanged não autoriza forçar branch recente' {
        $f = New-Fixture -Merged
        Test-Git $f.Worktree @('update-index', '--assume-unchanged', 'tracked.txt') | Out-Null
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'preservar pendência oculta'
        $threw = $false
        try { Plan $f @{ Apply = $true; ConfirmInactive = $true; WorktreePath = @($f.Worktree); Confirm = $false } | Out-Null }
        catch { $threw = $true }
        Assert $threw 'Pendência oculta não deveria autorizar remoção forçada de branch recente.'
        Assert ((Get-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt')) -eq 'preservar pendência oculta') 'A pendência oculta foi perdida.'
    }
    Test-Case 'índice com intenção de adicionar preserva a worktree antiga' {
        $f = New-Fixture -Merged -BranchAgeDays 8
        Set-Content -LiteralPath (Join-Path $f.Worktree 'intent.txt') -Value 'preservar intenção de adicionar'
        Test-Git $f.Worktree @('add', '-N', 'intent.txt') | Out-Null
        $row = WorktreeRow (Plan $f) $f
        Assert (-not $row.Eligible -and $row.Reason -match 'intenção') 'O estado especial do índice deveria bloquear o snapshot.'
    }
    Test-Case 'alteração local após o backup impede a remoção' {
        $f = New-Fixture -Merged -BranchAgeDays 8
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'preservar'
        $global:cleanupGitExecutable = (Get-Command git -CommandType Application | Select-Object -First 1).Source
        $global:cleanupLateFile = Join-Path $f.Worktree 'depois-do-backup.txt'
        function global:git {
            & $global:cleanupGitExecutable @args
            $code = $LASTEXITCODE
            if ($code -eq 0 -and $args -contains 'bundle' -and $args -contains 'verify') {
                [IO.File]::WriteAllText($global:cleanupLateFile, 'preservar mudança concorrente')
            }
            $global:LASTEXITCODE = $code
        }
        $threw = $false
        try { Plan $f @{ Apply = $true; ConfirmInactive = $true; WorktreePath = @($f.Worktree); Confirm = $false } | Out-Null }
        catch { $threw = $true }
        finally { Remove-Item Function:\git; Remove-Variable cleanupGitExecutable, cleanupLateFile -Scope Global }
        Assert $threw 'Uma alteração após o backup deveria bloquear a remoção.'
        Assert (Test-Path -LiteralPath (Join-Path $f.Worktree 'depois-do-backup.txt')) 'A mudança concorrente foi perdida.'
    }
    Test-Case 'PR squash comprova o tip exato, preservando commits posteriores' {
        $f = New-Fixture
        $head = Test-Git $f.Worktree @('rev-parse', 'HEAD')
        Test-Git $f.Repo @('merge', '--squash', 'feature/test') | Out-Null
        Test-Git $f.Repo @('commit', '-m', 'squash') | Out-Null
        Test-Git $f.Repo @('push', 'origin', 'main') | Out-Null
        $global:cleanupTestPulls = @(@{
            number = 42; merged_at = [DateTimeOffset]::UtcNow.AddDays(-10).ToString('o')
            base = @{ ref = 'main' }; head = @{ ref = 'feature/test'; sha = $head }
            merge_commit_sha = (Test-Git $f.Repo @('rev-parse', 'main'))
        })
        $row = WorktreeRow (Plan $f @{ GitHubRepository = 'fixture/cleanup' }) $f
        Assert ($row.Eligible -and $row.Integration -match '#42') "O squash deveria ser comprovado pelo PR: $($row.Reason)"
        Set-Content -LiteralPath (Join-Path $f.Worktree 'posterior.txt') -Value 'não integrado'
        Test-Git $f.Worktree @('add', '.') | Out-Null
        Test-Git $f.Worktree @('commit', '-m', 'posterior') | Out-Null
        Assert (-not (WorktreeRow (Plan $f @{ GitHubRepository = 'fixture/cleanup' }) $f).Eligible) 'Commit posterior ao PR foi considerado integrado.'
    }
    Test-Case 'GitHub indisponível e base remota desatualizada impedem limpeza' {
        $f = New-Fixture
        $global:cleanupTestGhCode = 1
        Assert (-not (WorktreeRow (Plan $f @{ GitHubRepository = 'fixture/cleanup' }) $f).Eligible) 'Falha do GitHub liberou a limpeza.'
        Test-Git $f.Repo @('update-ref', 'refs/remotes/origin/main', 'feature/test') | Out-Null
        $threw = $false
        try { Plan $f | Out-Null } catch { $threw = $true }
        Assert $threw 'Base remota desatualizada deveria interromper.'
    }
}
finally {
    Remove-Item Function:\gh
    Remove-Variable cleanupTestPulls, cleanupTestGhCode -Scope Global
    $resolved = [IO.Path]::GetFullPath($testRoot)
    Assert ([IO.Path]::GetDirectoryName($resolved) -eq [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetTempPath())) 'Raiz temporária inesperada.'
    Assert ([IO.Path]::GetFileName($resolved).StartsWith('agenza limpeza ')) 'Diretório temporário inesperado.'
    Remove-Item -LiteralPath $resolved -Recurse -Force
}
if ($failures.Count) { throw ($failures -join "`n") }
Write-Host 'Todos os testes passaram.'
