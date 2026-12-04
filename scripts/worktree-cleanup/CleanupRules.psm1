Set-StrictMode -Version Latest

function Get-NormalizedPath([string] $Path) {
    [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath($Path))
}

function Test-EqualPath([string] $Left, [string] $Right) {
    $comparison = if ($IsWindows) { [StringComparison]::OrdinalIgnoreCase } else { [StringComparison]::Ordinal }
    [string]::Equals((Get-NormalizedPath $Left), (Get-NormalizedPath $Right), $comparison)
}

function Test-PathWithin([string] $Path, [string] $Root) {
    $comparison = if ($IsWindows) { [StringComparison]::OrdinalIgnoreCase } else { [StringComparison]::Ordinal }
    $prefix = (Get-NormalizedPath $Root) + [IO.Path]::DirectorySeparatorChar
    (Test-EqualPath $Path $Root) -or (Get-NormalizedPath $Path).StartsWith($prefix, $comparison)
}

function Test-ProtectedBranch([string] $Branch, [string] $BaseBranch) {
    $Branch -match '^(main|master|develop|release(?:/.*)?)$' -or $Branch -ceq $BaseBranch
}

function Get-WorktreeLocationBlock($Worktree, $Policy) {
    foreach ($checkout in $Policy.ProtectedCheckouts) {
        if (Test-EqualPath $Worktree.Path $checkout) { return 'checkout principal, atual ou do script' }
    }
    foreach ($path in $Policy.ProtectedPaths) {
        if ((Test-PathWithin $Worktree.Path $path) -or (Test-PathWithin $path $Worktree.Path)) { return 'caminho protegido' }
    }
    foreach ($root in $Policy.ManagedRoots) {
        if (Test-PathWithin $Worktree.Path $root) { return 'gerenciada pelo aplicativo; use a limpeza do Codex' }
    }
    $allowed = @($Policy.AllowedRoots | Where-Object {
        (Test-PathWithin $Worktree.Path $_) -and -not (Test-EqualPath $Worktree.Path $_)
    })
    if (-not $allowed.Count) { return 'fora das raízes permitidas' }
    if ($Worktree.Locked -or $Worktree.Prunable) { return 'worktree bloqueada ou registro pendente de revisão' }
    $null
}

function Get-InspectionBlock([string] $Problem) {
    switch ($Problem) {
        '' { return $null }
        'MissingDirectory' { return 'diretório ausente; revisar registro manualmente' }
        'ReparsePath' { return 'caminho com link simbólico ou junction' }
        'NestedWorktree' { return 'contém outra worktree' }
        'UnexpectedRoot' { return 'raiz Git inesperada' }
        'DifferentRepository' { return 'worktree pertence a outro repositório' }
        'GitOperation' { return 'operação Git em andamento' }
        'HiddenIndexEntries' { return 'índice com arquivos ocultos; revisar antes da limpeza' }
        'Submodules' { return 'contém submódulos' }
        'NestedRepository' { return 'contém um repositório Git aninhado' }
        'ReparseEntry' { return 'contém link simbólico ou junction' }
        default { throw "Resultado de inspeção desconhecido: $Problem" }
    }
}

function Get-PendingChangesBlock([bool] $HasChanges, [string] $Branch, $BranchAgeDays, $Policy) {
    if ($HasChanges -and (-not $Branch -or $BranchAgeDays -lt $Policy.PendingAfterDays)) {
        return "alterações pendentes; exige branch sem alterações há pelo menos $($Policy.PendingAfterDays) dias"
    }
    $null
}

function Get-RetentionDecision([DateTimeOffset] $Activity, $Integration, $Policy, [DateTimeOffset] $Now) {
    if ($Integration -and $Integration.MergedAt -and $Integration.MergedAt -gt $Activity) { $Activity = $Integration.MergedAt }
    $age = [Math]::Floor(($Now - $Activity).TotalDays)
    $reason = ''
    if (-not $Integration) {
        $reason = if ($age -ge $Policy.StaleAfterDays) { 'antiga sem integração comprovada; somente revisão' }
                  else { 'integração não comprovada' }
    }
    elseif ($age -lt $Policy.MergedAfterDays) { $reason = 'dentro do prazo de retenção' }
    [pscustomobject]@{ Eligible = -not $reason; AgeDays = $age; Reason = $reason }
}

function Test-DisposableIgnoredFile([string] $Path) {
    $Path -match '(^|/)(node_modules|bin|obj|dist|dist-ssr|coverage|coverage-results|TestResults|__pycache__|\.venv|\.pytest_cache|\.ruff_cache)/' -or
        $Path -match '(^|/)(coverage\.json|coverage\.cobertura\.xml|\.coverage)$'
}

Export-ModuleMember -Function Get-NormalizedPath, Test-EqualPath, Test-PathWithin, Test-ProtectedBranch,
    Get-WorktreeLocationBlock, Get-InspectionBlock, Get-PendingChangesBlock, Get-RetentionDecision, Test-DisposableIgnoredFile
