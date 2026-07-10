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

Write-Host "Git status:"
git -C $Root status --short --branch

Write-Host ""
Write-Host "Unstaged changes:"
git -C $Root diff --name-status

Write-Host ""
Write-Host "Staged changes:"
git -C $Root diff --cached --name-status
