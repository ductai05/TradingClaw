[CmdletBinding()]
param(
    [string]$RepoRoot
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$ScriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
if ([string]::IsNullOrWhiteSpace($RepoRoot)) {
    $RepoRoot = (Resolve-Path -LiteralPath (Join-Path $ScriptDir "..\..")).Path
}

$Root = (Resolve-Path -LiteralPath $RepoRoot).Path
$Frontend = Join-Path $Root "src\web"

Write-Host "Codex preflight for $Root"
Write-Host "Secret-like files are not read by this script."

Write-Host ""
Write-Host "Git status:"
git -C $Root status --short --branch

Write-Host ""
Write-Host "Worktrees:"
git -C $Root worktree list

Write-Host ""
Write-Host "Frontend package:"
if (Test-Path -LiteralPath (Join-Path $Frontend "package.json")) {
    Write-Host "Found src/web/package.json"
} else {
    Write-Warning "Missing src/web/package.json"
}

Write-Host ""
Write-Host "npm.cmd:"
$Npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
if ($null -eq $Npm) {
    Write-Warning "npm.cmd was not found. PowerShell npm.ps1 may be blocked by execution policy."
} else {
    Write-Host $Npm.Source
}

Write-Host ""
Write-Host "Codex config compatibility:"
$CodexConfig = Join-Path $env:USERPROFILE ".codex\config.toml"
if (Test-Path -LiteralPath $CodexConfig) {
    $TierLine = Select-String -LiteralPath $CodexConfig -Pattern '^\s*service_tier\s*=' | Select-Object -First 1
    if ($TierLine -and $TierLine.Line -match '"default"') {
        Write-Warning 'service_tier is "default"; Codex CLI 0.130.0 expects "fast" or "flex".'
    } elseif ($TierLine) {
        Write-Host $TierLine.Line
    } else {
        Write-Host "No service_tier line found."
    }
} else {
    Write-Warning "No Codex config found at $CodexConfig"
}

Write-Host ""
Write-Host "Next steps:"
Write-Host "1. Use scripts/codex/codex-frontend-check.ps1 for frontend checks."
Write-Host "2. Use docs/codex/frontend-ui-workflow.md for Spec Kit and browser QA flow."
