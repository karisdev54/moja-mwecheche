# Run from anywhere:  powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
Set-Location (Split-Path $PSScriptRoot)

$out = if ($env:BACKUP_DIR) { $env:BACKUP_DIR } else { "C:\keyandgo-backups" }
New-Item -ItemType Directory -Force -Path $out | Out-Null
$env:BACKUP_DIR = $out
$stamp = Get-Date -Format "yyyy-MM-dd"

$secure = Read-Host "Paste the database connection string" -AsSecureString
$url = [System.Net.NetworkCredential]::new("", $secure).Password

pg_dump $url --no-owner --no-privileges --schema=public --schema=auth --schema=storage -f "$out\db-$stamp.sql"
if ($LASTEXITCODE -ne 0) { Write-Host "The database copy FAILED"; exit 1 }
Write-Host "Database saved: $out\db-$stamp.sql"

node --env-file=.env.local "$PSScriptRoot\backup-storage.mjs"