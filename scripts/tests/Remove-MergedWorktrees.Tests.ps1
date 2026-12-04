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

class CleanupTestInput : System.IO.TextReader {
    [string] $Answer
    [scriptblock] $BeforeRead
    CleanupTestInput([string] $Answer, [scriptblock] $BeforeRead) {
        $this.Answer = $Answer
        $this.BeforeRead = $BeforeRead
    }
    [string] ReadLine() {
        $null = $this.BeforeRead.Invoke()
        return $this.Answer
    }
}

function Run-Cleanup($Fixture, [hashtable] $Options = @{}, [AllowNull()] [object] $Answer = 'n', [scriptblock] $BeforeConfirmation) {
    $parameters = @{ RepositoryPath = $Fixture.Repo; MergedAfterDays = 0 }
    foreach ($key in $Options.Keys) { $parameters[$key] = $Options[$key] }
    $inputText = if ($null -eq $Answer) { '' } else { [string] $Answer + "`n" }
    $reader = if ($BeforeConfirmation) { [CleanupTestInput]::new([string] $Answer, $BeforeConfirmation) }
              else { [IO.StringReader]::new($inputText) }
    $previousInput = [Console]::In
    try {
        [Console]::SetIn($reader)
        $messages = @(& $ScriptPath @parameters 6>&1)
        ($messages | ForEach-Object { $_.ToString() }) -join "`n"
    }
    finally { [Console]::SetIn($previousInput); $reader.Dispose() }
}

function Assert-Preserved($Fixture) {
    Assert (Test-Path -LiteralPath $Fixture.Worktree) 'A worktree deveria permanecer.'
    Assert ([bool](Test-Git $Fixture.Repo @('branch', '--list', 'feature/test'))) 'A branch deveria permanecer.'
}

function Test-Case([string] $Name, [scriptblock] $Body) {
    if ($Name -notlike $TestName) { return }
    $global:cleanupTestPulls = @()
    $global:cleanupTestGhCode = 0
    try { & $Body; Write-Host "PASSOU: $Name" }
    catch { $failures.Add("${Name}: $($_.Exception.Message)"); Write-Host "FALHOU: $Name — $_"; Write-Host $_.ScriptStackTrace }
}

try {
    Test-Case 'relatório precede confirmação e cancelar não altera nada' {
        $f = New-Fixture -Merged
        $refs = Test-Git $f.Repo @('show-ref')
        $text = Run-Cleanup $f
        Assert ($text.IndexOf('Tipo') -lt $text.IndexOf('Enter ou Y')) 'O relatório deve aparecer antes da confirmação.'
        Assert ($text -match 'Excluir: 1 worktree\(s\) e 1 branch\(es\)') 'A branch da worktree deveria estar incluída no plano.'
        Assert ($text -match 'Limpeza cancelada') 'Deveria cancelar.'
        Assert-Preserved $f
        Assert ((Test-Git $f.Repo @('show-ref')) -eq $refs) 'Cancelar alterou refs.'
        Assert (-not (Test-Path -LiteralPath (Join-Path $f.Repo '.git/worktree-cleanup.lock'))) 'Cancelar gravou um lock.'
    }
    Test-Case 'Enter remove worktree e branch sem gerar backup' {
        $f = New-Fixture -Merged
        $text = Run-Cleanup $f -Answer ''
        Assert (-not (Test-Path -LiteralPath $f.Worktree)) 'Enter deveria remover a worktree.'
        Assert (-not (Test-Git $f.Repo @('branch', '--list', 'feature/test'))) 'A branch deveria ser removida.'
        Assert ($text -match '2 item\(ns\) removido') 'Deveria remover os dois itens.'
        Assert (-not (Test-Path -LiteralPath (Join-Path $f.Repo '.git/worktree-cleanup'))) 'Não deveria criar diretório de backup.'
        Assert (-not (Test-Git $f.Repo @('for-each-ref', '--format=%(refname)', 'refs/worktree-cleanup/'))) 'Não deveria criar refs de backup.'
        Assert (Test-Path -LiteralPath (Join-Path $f.Repo 'tracked.txt')) 'O checkout principal deve permanecer.'
        Assert ([bool](Test-Git $f.Repo @('branch', '--list', 'main'))) 'Main deve permanecer.'
    }
    Test-Case 'Y e y confirmam a limpeza' {
        foreach ($answer in @('Y', 'y')) {
            $f = New-Fixture -Merged
            Run-Cleanup $f -Answer $answer | Out-Null
            Assert (-not (Test-Path -LiteralPath $f.Worktree)) "$answer deveria confirmar."
        }
    }
    Test-Case 'outras respostas e ausência de entrada cancelam' {
        $f = New-Fixture -Merged
        foreach ($answer in @('N', 'yes', 'talvez', ' ')) {
            $text = Run-Cleanup $f -Answer $answer
            Assert ($text -match 'Limpeza cancelada') 'A resposta deveria cancelar.'
            Assert-Preserved $f
        }
        $text = Run-Cleanup $f -Answer $null
        Assert ($text -match 'Limpeza cancelada') 'Fim da entrada não pode ser interpretado como Enter.'
        Assert-Preserved $f
    }
    Test-Case 'prazo de retenção preserva itens recentes sem pedir confirmação' {
        $f = New-Fixture -Merged
        $text = Run-Cleanup $f @{ MergedAfterDays = 7 } -Answer 'Y'
        Assert ($text -match 'Nenhum item elegível') 'Deveria preservar por retenção.'
        Assert ($text -notmatch 'Enter ou Y') 'Sem candidatas não deveria perguntar.'
        Assert-Preserved $f
    }
    Test-Case 'pendências recentes e arquivos ignorados desconhecidos preservam worktree e branch' {
        $f = New-Fixture -Merged
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'pendente'
        Run-Cleanup $f -Answer 'Y' | Out-Null
        Assert-Preserved $f
        Test-Git $f.Worktree @('restore', 'tracked.txt') | Out-Null
        Set-Content -LiteralPath (Join-Path $f.Worktree 'novo.txt') -Value 'novo'
        Run-Cleanup $f -Answer 'Y' | Out-Null
        Assert-Preserved $f
        Remove-Item -LiteralPath (Join-Path $f.Worktree 'novo.txt')
        Set-Content -LiteralPath (Join-Path $f.Worktree '.env') -Value 'preservar'
        Run-Cleanup $f -Answer 'Y' | Out-Null
        Assert-Preserved $f
    }
    Test-Case 'branch com sete dias permite descartar todas as pendências sem backup' {
        $f = New-Fixture -Merged -BranchAgeDays 7
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'staged'
        Test-Git $f.Worktree @('add', 'tracked.txt') | Out-Null
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'unstaged'
        Set-Content -LiteralPath (Join-Path $f.Worktree "novo João's.txt") -Value 'novo'
        Set-Content -LiteralPath (Join-Path $f.Worktree 'intent.txt') -Value 'intenção'
        Test-Git $f.Worktree @('add', '-N', 'intent.txt') | Out-Null
        [IO.Directory]::CreateDirectory((Join-Path $f.Worktree 'bin')) | Out-Null
        [IO.File]::WriteAllBytes((Join-Path $f.Worktree 'bin/disposable.dll'), [byte[]]@(0, 1, 255))
        $text = Run-Cleanup $f -Answer ''
        Assert ($text -match 'pendências elegíveis serão descartadas') 'O relatório deveria mostrar o descarte.'
        Assert (-not (Test-Path -LiteralPath $f.Worktree)) 'A worktree antiga deveria ser removida.'
        Assert (-not (Test-Git $f.Repo @('branch', '--list', 'feature/test'))) 'A branch integrada deveria ser removida.'
        Assert (-not (Test-Path -LiteralPath (Join-Path $f.Repo '.git/worktree-cleanup'))) 'Não deveria gerar backup.'
    }
    Test-Case 'movimentação recente da branch reinicia o prazo para pendências' {
        $f = New-Fixture -Merged -BranchAgeDays 8
        $head = Test-Git $f.Worktree @('rev-parse', 'HEAD')
        Test-Git $f.Repo @('update-ref', '--create-reflog', 'refs/heads/feature/test', 'HEAD^') | Out-Null
        Test-Git $f.Repo @('update-ref', 'refs/heads/feature/test', $head) | Out-Null
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'pendente'
        Run-Cleanup $f -Answer 'Y' | Out-Null
        Assert-Preserved $f
    }
    Test-Case 'branch antiga sem integração permanece somente para revisão' {
        $f = New-Fixture -BranchAgeDays 40
        $text = Run-Cleanup $f -Answer 'Y'
        Assert ($text -match 'antiga sem integração') 'Deveria sinalizar para revisão.'
        Assert-Preserved $f
    }
    Test-Case 'bloqueios, operação Git e caminhos protegidos preservam itens' {
        $f = New-Fixture -Merged
        Test-Git $f.Repo @('worktree', 'lock', $f.Worktree) | Out-Null
        Run-Cleanup $f -Answer 'Y' | Out-Null
        Assert-Preserved $f
        Test-Git $f.Repo @('worktree', 'unlock', $f.Worktree) | Out-Null
        $state = Test-Git $f.Worktree @('rev-parse', '--path-format=absolute', '--git-path', 'rebase-merge')
        [IO.Directory]::CreateDirectory($state) | Out-Null
        Run-Cleanup $f -Answer 'Y' | Out-Null
        Assert-Preserved $f
        Remove-Item -LiteralPath $state
        Run-Cleanup $f @{ ProtectedPath = @($f.Worktree) } -Answer 'Y' | Out-Null
        Assert-Preserved $f
        Run-Cleanup $f @{ ManagedRoot = @((Split-Path $f.Worktree -Parent)) } -Answer 'Y' | Out-Null
        Assert-Preserved $f
        Push-Location -LiteralPath $f.Worktree
        try { Run-Cleanup $f -Answer 'Y' | Out-Null; Assert-Preserved $f }
        finally { Pop-Location }
    }
    Test-Case 'repositório aninhado e flags que ocultam alterações bloqueiam' {
        $f = New-Fixture -Merged
        $nested = Join-Path $f.Worktree 'node_modules/nested'
        [IO.Directory]::CreateDirectory($nested) | Out-Null
        Test-Git $nested @('init') | Out-Null
        Run-Cleanup $f -Answer 'Y' | Out-Null
        Assert-Preserved $f
        $f = New-Fixture -Merged
        Test-Git $f.Worktree @('update-index', '--assume-unchanged', 'tracked.txt') | Out-Null
        Set-Content -LiteralPath (Join-Path $f.Worktree 'tracked.txt') -Value 'oculta'
        Run-Cleanup $f -Answer 'Y' | Out-Null
        Assert-Preserved $f
    }
    Test-Case 'referência simbólica não permite excluir main' {
        $f = New-Fixture -Merged
        Test-Git $f.Repo @('symbolic-ref', 'refs/heads/feature/alias', 'refs/heads/main') | Out-Null
        Run-Cleanup $f -Answer 'Y' | Out-Null
        Assert ([bool](Test-Git $f.Repo @('branch', '--list', 'main'))) 'Main deveria permanecer.'
        Assert ((Test-Git $f.Repo @('symbolic-ref', 'refs/heads/feature/alias')) -eq 'refs/heads/main') 'A referência simbólica deveria permanecer.'
    }
    Test-Case 'branch local integrada sem worktree também é removida' {
        $f = New-Fixture -Merged
        Test-Git $f.Repo @('worktree', 'remove', $f.Worktree) | Out-Null
        $text = Run-Cleanup $f -Answer 'Y'
        Assert ($text -match 'Excluir: 0 worktree\(s\) e 1 branch\(es\)') 'Deveria planejar somente a branch.'
        Assert (-not (Test-Git $f.Repo @('branch', '--list', 'feature/test'))) 'A branch deveria ser removida.'
    }
    Test-Case 'squash é comprovado pelo PR e commits posteriores são preservados' {
        $f = New-Fixture
        $head = Test-Git $f.Worktree @('rev-parse', 'HEAD')
        Test-Git $f.Repo @('merge', '--squash', 'feature/test') | Out-Null
        Test-Git $f.Repo @('commit', '-m', 'squash') | Out-Null
        Test-Git $f.Repo @('push', 'origin', 'main') | Out-Null
        $global:cleanupTestPulls = @(@{ number = 42; merged_at = [DateTimeOffset]::UtcNow.AddDays(-10).ToString('o')
            base = @{ ref = 'main' }; head = @{ ref = 'feature/test'; sha = $head }
            merge_commit_sha = (Test-Git $f.Repo @('rev-parse', 'main')) })
        $text = Run-Cleanup $f @{ GitHubRepository = 'fixture/cleanup' }
        Assert ($text -match 'Excluir: 1 worktree\(s\) e 1 branch\(es\)') 'O squash deveria ser comprovado.'
        Set-Content -LiteralPath (Join-Path $f.Worktree 'posterior.txt') -Value 'posterior'
        Test-Git $f.Worktree @('add', '.') | Out-Null
        Test-Git $f.Worktree @('commit', '-m', 'posterior') | Out-Null
        Run-Cleanup $f @{ GitHubRepository = 'fixture/cleanup' } -Answer 'Y' | Out-Null
        Assert-Preserved $f
    }
    Test-Case 'GitHub indisponível e base desatualizada bloqueiam limpeza' {
        $f = New-Fixture
        $global:cleanupTestGhCode = 1
        Run-Cleanup $f @{ GitHubRepository = 'fixture/cleanup' } -Answer 'Y' | Out-Null
        Assert-Preserved $f
        Test-Git $f.Repo @('update-ref', 'refs/remotes/origin/main', 'feature/test') | Out-Null
        $threw = $false
        try { Run-Cleanup $f -Answer 'Y' | Out-Null } catch { $threw = $true }
        Assert $threw 'A base desatualizada deveria interromper.'
        Assert-Preserved $f
    }
    Test-Case 'mudança de commit durante confirmação impede exclusão' {
        $f = New-Fixture -Merged
        $headBefore = Test-Git $f.Worktree @('rev-parse', 'HEAD')
        $gitCommand = ${function:Test-Git}
        $callback = {
            Set-Content -LiteralPath (Join-Path $f.Worktree 'posterior.txt') -Value 'concorrente'
            & $gitCommand $f.Worktree @('add', '.') | Out-Null
            & $gitCommand $f.Worktree @('commit', '-m', 'concorrente') | Out-Null
        }.GetNewClosure()
        $threw = $false
        try { Run-Cleanup $f -Answer 'Y' -BeforeConfirmation $callback | Out-Null } catch { $threw = $true }
        Assert $threw 'Mudança do commit deveria interromper.'
        Assert ((Test-Git $f.Worktree @('rev-parse', 'HEAD')) -ne $headBefore) 'O teste deveria ter criado o commit concorrente.'
        Assert-Preserved $f
    }
    Test-Case 'worktree bloqueada após relatório mantém sua branch' {
        $f = New-Fixture -Merged
        $gitCommand = ${function:Test-Git}
        $callback = { & $gitCommand $f.Repo @('worktree', 'lock', $f.Worktree) | Out-Null }.GetNewClosure()
        Run-Cleanup $f -Answer 'Y' -BeforeConfirmation $callback | Out-Null
        Assert-Preserved $f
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
