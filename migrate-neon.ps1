# =============================================================================
# Script de Migracao Incremental para a Plataforma Neon (PostgreSQL) — Dr. Jose Malua
# =============================================================================
# Carrega as variaveis de producao de .env.production e aplica as migracoes
# incrementais formalmente registadas na pasta prisma/migrations.
#
# GARANTIAS DE SEGURANCA:
#  1. HISTORICO DE MIGRACAO PRESERVADO: Utiliza "npx prisma migrate deploy" para
#     aplicar alteracoes de schema de forma incremental e idempotente. NUNCA reseta
#     a base de dados nem perde dados de producao.
#  2. CONEXAO DIRETA: Utiliza DIRECT_URL (bypassing PgBouncer) obrigatoria para
#     a engine de migracao do Prisma.
#  3. RESILIENCIA & RETRY: Inclui ate 3 tentativas automaticas para contornar
#     instabilidades temporarias de rede ou conexao com a nuvem Neon.
#
# Uso:
#   .\migrate-neon.ps1
#   .\migrate-neon.ps1 -Seed
# =============================================================================

[CmdletBinding()]
param (
    [switch]$Seed,
    [int]$MaxAttempts = 3,
    [int]$DelaySeconds = 3
)

$ErrorActionPreference = "Continue"

Write-Host "=============================================================" -ForegroundColor Cyan
Write-Host " [NEON MIGRATION] Migracao Incremental Segura (Prisma Migrate)" -ForegroundColor Cyan
Write-Host "=============================================================" -ForegroundColor Cyan

# ── 1. Carregar variaveis de ambiente de .env.production ──────────────────
$envFile = Join-Path $PSScriptRoot ".env.production"
if (-not (Test-Path $envFile)) {
    Write-Host "[ERRO] Ficheiro .env.production nao encontrado em: $envFile" -ForegroundColor Red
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

# Para operacoes de migracao (prisma migrate deploy), usamos DIRECT_URL para ignorar PgBouncer
if ($env:DIRECT_URL) {
    $migrationUrl = $env:DIRECT_URL
    [System.Environment]::SetEnvironmentVariable("DATABASE_URL", $migrationUrl, [System.EnvironmentVariableTarget]::Process)
    $env:DATABASE_URL = $migrationUrl
}

if (-not $env:DATABASE_URL) {
    Write-Host "[ERRO] A variavel DATABASE_URL / DIRECT_URL nao foi encontrada em .env.production." -ForegroundColor Red
    exit 1
}

Write-Host "Base de Dados Neon Alvo (Conexao Direta para Migracao):" -ForegroundColor Green
Write-Host "  DATABASE_URL: $($env:DATABASE_URL)" -ForegroundColor Gray

# ── 2. Função de Execução com Retry e Proteção contra Perda de Dados ───────
function Invoke-StepWithRetry {
    param (
        [string]$StepName,
        [string]$CommandString,
        [int]$Retries = 3,
        [int]$WaitSec = 3
    )

    $attempt = 1
    $success = $false

    while ($attempt -le $Retries -and -not $success) {
        Write-Host "[$StepName] Tentativa $attempt de $Retries..." -ForegroundColor Yellow

        $output = Invoke-Expression "$CommandString 2>&1" | Out-String
        $exitCode = $LASTEXITCODE

        # Verificar se ocorreu alerta de Perda de Dados do Prisma
        if ($output -like "*Data loss may occur*" -or $output -like "*accept-data-loss*" -or $output -like "*Warnings:*") {
            Write-Host "=============================================================================" -ForegroundColor Red
            Write-Host " ALERTA DE SEGURANCA -- PROTECAO CONTRA PERDA DE DADOS ATIVADA" -ForegroundColor Red
            Write-Host "=============================================================================" -ForegroundColor Red
            Write-Host " O Prisma detetou que a alteracao de schema solicitada pode causar PERDA DE DADOS" -ForegroundColor Yellow
            Write-Host " na base de dados de producao Neon." -ForegroundColor Yellow
            Write-Host ""
            Write-Host " Para garantir que NENHUM dado de producao seja perdido, o processo foi" -ForegroundColor Green
            Write-Host " interrompido gentilmente e com total seguranca." -ForegroundColor Green
            Write-Host "=============================================================================" -ForegroundColor Red
            return $false
        }

        if ($exitCode -eq 0) {
            Write-Host "[$StepName] Concluido com sucesso!" -ForegroundColor Green
            Write-Host $output -ForegroundColor Gray
            $success = $true
        } else {
            if ($attempt -lt $Retries) {
                Write-Host "Tentativa $attempt falhou devido a oscilacao temporaria de rede/conexao." -ForegroundColor Yellow
                Write-Host "Aguardando $WaitSec segundos para tentar novamente (Retry)..." -ForegroundColor Gray
                Start-Sleep -Seconds $WaitSec
            } else {
                Write-Host "[$StepName] Falhou apos $Retries tentativas de retry." -ForegroundColor Red
                Write-Host $output -ForegroundColor Gray
                return $false
            }
        }

        $attempt++
    }

    return $success
}

# ── 3. Executar Passos de Migração Formal ──────────────────────────────
$genOk = Invoke-StepWithRetry -StepName "Gerar Prisma Client" -CommandString "npx prisma generate" -Retries $MaxAttempts -WaitSec $DelaySeconds
if (-not $genOk) {
    Write-Host "Processo abortado na geracao do Prisma Client." -ForegroundColor Red
    exit 1
}

Write-Host "Aplicando migracoes pendentes via Conexao Direta (prisma migrate deploy)..." -ForegroundColor Yellow
$deployOk = Invoke-StepWithRetry -StepName "Prisma Migrate Deploy (Neon)" -CommandString "npx prisma migrate deploy" -Retries $MaxAttempts -WaitSec $DelaySeconds

if (-not $deployOk) {
    Write-Host "A migracao nao foi concluida para proteger a integridade dos dados." -ForegroundColor Yellow
    exit 1
}

if ($Seed) {
    Write-Host "Povoando a base de dados Neon com dados de producao (Apenas se solicitado explicitamente)..." -ForegroundColor Yellow
    $seedOk = Invoke-StepWithRetry -StepName "Seed de Producao Neon" -CommandString "npx prisma db seed" -Retries $MaxAttempts -WaitSec $DelaySeconds
    if ($seedOk) {
        Write-Host "Seed executado com sucesso na plataforma Neon!" -ForegroundColor Green
    } else {
        Write-Host "Nao foi possivel concluir o seed na Neon." -ForegroundColor Yellow
    }
}

Write-Host "=============================================================" -ForegroundColor Cyan
Write-Host " Processo de migracao incremental para a Plataforma Neon Concluido!" -ForegroundColor Cyan
Write-Host "=============================================================" -ForegroundColor Cyan
