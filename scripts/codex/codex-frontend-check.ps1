[CmdletBinding()]
param(
    [string]$RepoRoot,
    [switch]$SkipLint,
    [switch]$SkipTest,
    [switch]$SkipBuild
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$ScriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
if ([string]::IsNullOrWhiteSpace($RepoRoot)) {
    $RepoRoot = (Resolve-Path -LiteralPath (Join-Path $ScriptDir "..\..")).Path
}

$Root = (Resolve-Path -LiteralPath $RepoRoot).Path
$Frontend = Join-Path $Root "src\web"
$Npm = Get-Command npm.cmd -ErrorAction Stop
$script:NpmPath = $Npm.Source

function Invoke-NpmStep {
    param(
        [string]$Label,
        [string[]]$NpmArgs
    )

    Write-Host ""
    Write-Host "Running $Label"
    & $script:NpmPath @NpmArgs
    if ($LASTEXITCODE -ne 0) {
        throw "$Label failed with exit code $LASTEXITCODE"
    }
}

if (-not (Test-Path -LiteralPath (Join-Path $Frontend "package.json"))) {
    throw "Missing src/web/package.json under $Root"
}

Push-Location -LiteralPath $Frontend
try {
    if (-not $SkipLint) {
        Invoke-NpmStep -Label "lint" -NpmArgs @("run", "lint")
    }
    if (-not $SkipTest) {
        Invoke-NpmStep -Label "test" -NpmArgs @("test")
    }
    if (-not $SkipBuild) {
        Invoke-NpmStep -Label "build" -NpmArgs @("run", "build")
    }
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "Frontend checks completed."
