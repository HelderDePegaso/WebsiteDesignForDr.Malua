# =============================================================================
# Script de Migração para a Plataforma Neon (PostgreSQL) — Dr. José Malua
# =============================================================================
# Este script lê as credenciais de produção do ficheiro .env.production
# e submete todas as tabelas, enums e migrações do Prisma diretamente
# para a base de dados em nuvem Neon.
#
# Uso:
#   .\migrate-neon.ps1
#   .\migrate-neon.ps1 -Seed    (para submeter o schema e também executar o seed)
# =============================================================================

param (
    [switch]$Seed
)

$ErrorActionPreference = "Stop"

Write-Host "`n🚀 [NEON MIGRATION] Iniciando migração para a plataforma Neon PostgreSQL...`n" -ForegroundColor Cyan

# 1. Verificar existência do ficheiro .env.production
$envFile = Join-Path $PSScriptRoot ".env.production"

if (-not (Test-Path $envFile)) {
    Write-Host "❌ Ficheiro .env.production não encontrado em: $envFile" -ForegroundColor Red
    exit 1
}

Write-Host "📄 Carregando variáveis de ambiente de .env.production..." -ForegroundColor Yellow

# 2. Ler e carregar variáveis do .env.production para a sessão PowerShell
Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
        $key, $value = $line.Split("=", 2)
        $key = $key.Trim()
        $value = $value.Trim().Trim('"').Trim("'")
        [System.Environment]::SetEnvironmentVariable($key, $value, [System.EnvironmentVariableTarget]::Process)
    }
}

if (-not $env:DATABASE_URL) {
    Write-Host "❌ A variável DATABASE_URL não foi encontrada em .env.production" -ForegroundColor Red
    exit 1
}

Write-Host "🔗 Ligando à base de dados Neon:" -ForegroundColor Green
Write-Host "   DATABASE_URL: $($env:DATABASE_URL.Substring(0, [Math]::Min(50, $env:DATABASE_URL.Length)))..." -ForegroundColor Gray
if ($env:DIRECT_URL) {
    Write-Host "   DIRECT_URL:   $($env:DIRECT_URL.Substring(0, [Math]::Min(50, $env:DIRECT_URL.Length)))..." -ForegroundColor Gray
}

# 3. Gerar o cliente Prisma
Write-Host "`n📦 Gerando cliente Prisma..." -ForegroundColor Yellow
npx prisma generate

# 4. Sincronizar o Schema com a plataforma Neon
Write-Host "`n⚡ Enviando tabelas e migrações para a plataforma Neon (prisma db push)..." -ForegroundColor Yellow
npx prisma db push

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ Schema e migrações aplicados com sucesso na plataforma Neon!" -ForegroundColor Green
} else {
    Write-Host "`n❌ Erro ao aplicar migrações na plataforma Neon." -ForegroundColor Red
    exit $LASTEXITCODE
}

# 5. Opcional: Rodar o seed na base de dados Neon se o parâmetro -Seed for fornecido
if ($Seed) {
    Write-Host "`n🌱 Povoando a base de dados Neon com dados iniciais (npx prisma db seed)..." -ForegroundColor Yellow
    npx prisma db seed
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Seed de produção executado com sucesso na Neon!" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Falha ao executar o seed na Neon." -ForegroundColor Red
    }
}

Write-Host "`n=============================================================" -ForegroundColor Cyan
Write-Host " 🎉 Migração para a plataforma Neon concluída com sucesso!" -ForegroundColor Cyan
Write-Host "=============================================================`n"
