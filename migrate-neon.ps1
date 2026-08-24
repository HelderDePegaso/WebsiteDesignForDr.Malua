# =============================================================================
# Script de Migracao para a Plataforma Neon (PostgreSQL) — Dr. Jose Malua
# =============================================================================
# Carrega as variaveis de producao do ficheiro .env.production e submete
# todas as tabelas, enums e alteracoes de schema diretamente na Neon.
#
# GARANTIAS DE SEGURANCA:
#  1. PROTECAO CONTRA PERDA DE DADOS: O script NUNCA aceita perda de dados de
#     forma automatica. Se uma alteracao exigir destruicao de dados existentes,
#     o processo e interrompido com um aviso gentil ao utilizador.
#  2. RESILIENCIA & RETRY: Inclui ate 3 tentativas automaticas com intervalo
#     para contornar instabilidades temporarias de rede ou conexao com a nuvem Neon.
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
Write-Host " [NEON MIGRATION] Migracao Segura para Neon PostgreSQL" -ForegroundColor Cyan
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

if (-not $env:DATABASE_URL) {
    Write-Host "[ERRO] A variavel DATABASE_URL nao foi encontrada em .env.production." -ForegroundColor Red
    exit 1
}

Write-Host "Base de Dados Neon Alvo:" -ForegroundColor Green
Write-Host "  DATABASE_URL: $($env:DATABASE_URL)" -ForegroundColor Gray
if ($env:DIRECT_URL) {
    Write-Host "  DIRECT_URL:   $($env:DIRECT_URL)" -ForegroundColor Gray
}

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
            Write-Host " Para garantir que NENHUM dado do cliente seja perdido, o processo foi" -ForegroundColor Green
            Write-Host " interrompido gentilmente e com total seguranca." -ForegroundColor Green
            Write-Host ""
            Write-Host " MENSAGEM AO UTILIZADOR:" -ForegroundColor Cyan
            Write-Host " Devera ser aplicada outra solucao que culmina em perda de dados" -ForegroundColor Cyan
            Write-Host " (por exemplo, autorizando explicitamente a migracao destrutiva)." -ForegroundColor Cyan
            Write-Host "=============================================================================" -ForegroundColor Red
            return $false
        }

        if ($exitCode -eq 0) {
            Write-Host "[$StepName] Concluido com sucesso!" -ForegroundColor Green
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

# ── 3. Executar Passos com Retry ──────────────────────────────────────────
$genOk = Invoke-StepWithRetry -StepName "Gerar Prisma Client" -CommandString "npx prisma generate" -Retries $MaxAttempts -WaitSec $DelaySeconds
if (-not $genOk) {
    Write-Host "Processo abortado na geracao do Prisma Client." -ForegroundColor Red
    exit 1
}

Write-Host "Submetendo schema para a plataforma Neon (Com Protecao de Dados)..." -ForegroundColor Yellow
$pushOk = Invoke-StepWithRetry -StepName "Migracao Segura Neon" -CommandString "npx prisma db push --skip-generate" -Retries $MaxAttempts -WaitSec $DelaySeconds

if (-not $pushOk) {
    Write-Host "A migracao nao foi concluida para proteger a integridade dos dados." -ForegroundColor Yellow
    exit 1
}

if ($Seed) {
    Write-Host "Povoando a base de dados Neon com dados de producao..." -ForegroundColor Yellow
    $seedOk = Invoke-StepWithRetry -StepName "Seed de Producao Neon" -CommandString "npx prisma db seed" -Retries $MaxAttempts -WaitSec $DelaySeconds
    if ($seedOk) {
        Write-Host "Seed executado com sucesso na plataforma Neon!" -ForegroundColor Green
    } else {
        Write-Host "Nao foi possivel concluir o seed na Neon." -ForegroundColor Yellow
    }
}

Write-Host "=============================================================" -ForegroundColor Cyan
Write-Host " Processo de migracao para a Plataforma Neon Concluido!" -ForegroundColor Cyan
Write-Host "=============================================================" -ForegroundColor Cyan
