#requires -Version 7
param(
    [string] $RepositoryPath = (Join-Path $PSScriptRoot '..'),
    [string] $Source
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$target = [IO.Path]::GetFullPath($RepositoryPath)

function Invoke-Npm([string[]] $Arguments) {
    & npm @Arguments --prefer-offline --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw "Falha no npm: $($Arguments[0])." }
}

if (Test-Path (Join-Path $target 'node_modules')) {
    Write-Host 'node_modules já existe; nada a fazer.'
    return
}

if (-not $Source) {
    $listing = @(& git -C $target worktree list --porcelain)
    if ($LASTEXITCODE -ne 0 -or -not $listing[0].StartsWith('worktree ')) { throw 'Não foi possível localizar o checkout principal.' }
    $Source = $listing[0].Substring(9)
}
$source = [IO.Path]::GetFullPath($Source)

$sameLockfile = $source -ne $target -and
    (Test-Path (Join-Path $source 'node_modules')) -and
    (Get-FileHash (Join-Path $source 'package-lock.json')).Hash -eq (Get-FileHash (Join-Path $target 'package-lock.json')).Hash

Push-Location $target
try {
    if (-not ($IsWindows -and $sameLockfile)) {
        Write-Host 'Sem node_modules reaproveitável (outro lockfile ou fonte ausente); rodando npm ci.'
        Invoke-Npm @('ci')
        return
    }

    # Extracting ~27k files through npm takes over a minute on Windows; copying them takes seconds.
    $modules = @('node_modules') + @('apps', 'packages' |
        ForEach-Object { Join-Path $source $_ } |
        Where-Object { Test-Path $_ } |
        Get-ChildItem -Directory |
        Where-Object { Test-Path (Join-Path $_.FullName 'node_modules') } |
        ForEach-Object { [IO.Path]::GetRelativePath($source, (Join-Path $_.FullName 'node_modules')) })

    foreach ($relative in $modules) {
        robocopy (Join-Path $source $relative) (Join-Path $target $relative) /E /XJ /XD .vite .vite-temp /MT:16 /NFL /NDL /NJH /NJS /NP | Out-Null
        if ($LASTEXITCODE -ge 8) { throw "Falha ao copiar $relative (robocopy $LASTEXITCODE)." }
    }

    # Workspace packages are junctions to the checkout that owns them; point them at this one.
    $sourceRoot = $source.TrimEnd('\') + '\'
    foreach ($link in Get-ChildItem (Join-Path $source 'node_modules') -Force -Depth 1 | Where-Object LinkType) {
        $linkTarget = [string] $link.Target
        if (-not $linkTarget.StartsWith($sourceRoot, [StringComparison]::OrdinalIgnoreCase)) { throw "O link $($link.Name) aponta para fora do checkout de origem: $linkTarget" }
        $relativeLink = [IO.Path]::GetRelativePath($source, $link.FullName)
        New-Item -ItemType Junction -Path (Join-Path $target $relativeLink) -Target (Join-Path $target $linkTarget.Substring($sourceRoot.Length)) | Out-Null
    }

    Write-Host "node_modules copiado de $source."
    Invoke-Npm @('install')
}
finally {
    Pop-Location
}
