# =============================================================================
# Script de Seed para a Plataforma Neon (PostgreSQL) — Dr. José Malua
# =============================================================================
# Lê .env.production, sobrepõe DATABASE_URL/DIRECT_URL para a Neon,
# e executa o seed com até 3 tentativas automáticas.
# =============================================================================

[CmdletBinding()]
param (
    [int]$MaxAttempts = 3,
    [int]$DelaySeconds = 5
)

$ErrorActionPreference = "Continue"

Write-Host "=============================================================" -ForegroundColor Cyan
Write-Host " [NEON SEED] Seed de Dados na Plataforma Neon PostgreSQL" -ForegroundColor Cyan
Write-Host "=============================================================" -ForegroundColor Cyan

# ── 1. Carregar variaveis de .env.production ──────────────────────────────
$envFile = Join-Path $PSScriptRoot ".env.production"
if (-not (Test-Path $envFile)) {
    Write-Host "[ERRO] Ficheiro .env.production nao encontrado." -ForegroundColor Red
    exit 1
}

Write-Host "Carregando variaveis de ambiente de .env.production..." -ForegroundColor Yellow

Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
        $parts = $line.Split("=", 2)
        $k = $parts[0].Trim()
        $v = $parts[1].Trim().Trim('"').Trim("'")
        [System.Environment]::SetEnvironmentVariable($k, $v, [System.EnvironmentVariableTarget]::Process)
        Set-Item -Path "env:$k" -Value $v
    }
}

if (-not $env:DATABASE_URL) {
    Write-Host "[ERRO] DATABASE_URL nao encontrada em .env.production." -ForegroundColor Red
    exit 1
}

Write-Host "Neon Alvo: $($env:DATABASE_URL)" -ForegroundColor Gray

# ── 2. Seed com Retry ─────────────────────────────────────────────────────
$attempt = 1
$success = $false

while ($attempt -le $MaxAttempts -and -not $success) {
    Write-Host "[Seed Neon] Tentativa $attempt de $MaxAttempts..." -ForegroundColor Yellow

    $output = Invoke-Expression "npx prisma db seed 2>&1" | Out-String
    $exitCode = $LASTEXITCODE

    if ($exitCode -eq 0) {
        Write-Host $output
        Write-Host "=============================================================" -ForegroundColor Green
        Write-Host " [SUCESSO] Seed concluido com sucesso na Neon!" -ForegroundColor Green
        Write-Host "=============================================================" -ForegroundColor Green
        $success = $true
    } else {
        if ($attempt -lt $MaxAttempts) {
            Write-Host "Tentativa $attempt falhou. Aguardando $DelaySeconds segundos antes de tentar novamente..." -ForegroundColor Yellow
            Write-Host $output -ForegroundColor Gray
            Start-Sleep -Seconds $DelaySeconds
        } else {
            Write-Host "[ERRO] Seed falhou apos $MaxAttempts tentativas." -ForegroundColor Red
            Write-Host $output -ForegroundColor Gray
        }
    }

    $attempt++
}

if (-not $success) {
    exit 1
}
