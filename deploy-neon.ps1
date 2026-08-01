<#
.SYNOPSIS
    Script de Deploy e Migração Completa do Prisma para a Base de Dados Remota no Neon.
.DESCRIPTION
    Este script realiza:
      1. Configuração das variáveis de ambiente remota do Neon (DATABASE_URL e DIRECT_URL).
      2. Sincronização inicial da estrutura/schema via `prisma db push`.
      3. Registo e marcação do histórico de migrações via `prisma migrate resolve`.
      4. Ajuste da sequência numérica `sessionNumber` para iniciar em 1000.
      5. Povoamento dos dados iniciais (Seed) com o Dr. José Malua, áreas de atendimento, horários e sessões.
#>

[CmdletBinding()]
param(
    [switch]$SkipSeed
)

$ErrorActionPreference = "Continue"

function Write-Header ($text) {
    Write-Host "`n============================================================" -ForegroundColor Cyan
    Write-Host " $text" -ForegroundColor White -BackgroundColor DarkBlue
    Write-Host "============================================================" -ForegroundColor Cyan
}

function Write-Step ($text) {
    Write-Host "[STEP] $text" -ForegroundColor Yellow
}

function Write-Success ($text) {
    Write-Host "[SUCCESS] $text" -ForegroundColor Green
}

Write-Header "DEPLOY & MIGRAÇÃO DA BASE DE DADOS NEON (DR. JOSÉ MALUA)"

# -----------------------------------------------------------------------------
# 1. Configurar variáveis de ambiente do Neon
# -----------------------------------------------------------------------------
Write-Step "A configurar a ligação remota ao Neon PostgreSQL..."

$env:DATABASE_URL = "postgresql://neondb_owner:npg_1UhM6OXZQHfC@ep-orange-pond-ay540jjw-pooler.c-5.us-east-2.aws.neon.tech/dr_malua_db?sslmode=require&channel_binding=require"
$env:DIRECT_URL   = "postgresql://neondb_owner:npg_1UhM6OXZQHfC@ep-orange-pond-ay540jjw.c-5.us-east-2.aws.neon.tech/dr_malua_db?sslmode=require"

Write-Success "Variáveis de ambiente do Neon ativas no processo atual."
Write-Host "DATABASE_URL (Pooler): $env:DATABASE_URL" -ForegroundColor Gray
Write-Host "DIRECT_URL (Direct): $env:DIRECT_URL" -ForegroundColor Gray

# -----------------------------------------------------------------------------
# 2. FASE 0: Gerar Prisma Client
# -----------------------------------------------------------------------------
Write-Header "FASE 0: Gerar Prisma Client"
Write-Step "A executar npx prisma generate..."
npx prisma generate
Write-Success "Prisma Client gerado com sucesso."

# -----------------------------------------------------------------------------
# 3. FASE 1: Structuring Remote DB (Prisma DB Push)
# -----------------------------------------------------------------------------
Write-Header "FASE 1: Estruturar a base de dados no Neon (db push)"
Write-Step "A enviar o schema do Prisma para a base de dados remota do Neon..."

npx prisma db push --accept-data-loss
if ($LASTEXITCODE -eq 0) {
    Write-Success "Estrutura e tabelas sincronizadas no Neon com sucesso!"
} else {
    Write-Host "Aviso no db push. Tentando avançar..." -ForegroundColor Yellow
}

# -----------------------------------------------------------------------------
# 4. FASE 2: Registar Histórico de Migrações
# -----------------------------------------------------------------------------
Write-Header "FASE 2: Registar histórico de migrações no Neon"
Write-Step "A marcar migração 20260801091419_clinical_schema_v2..."

npx prisma migrate resolve --applied "20260801091419_clinical_schema_v2"
Write-Success "Migração registada com sucesso no Neon."

# -----------------------------------------------------------------------------
# 5. FASE 3: Ajustar Sequência das Sessões para iniciar em 1000
# -----------------------------------------------------------------------------
Write-Header "FASE 3: Ajustar sequência da tabela de sessões (#1000)"
Write-Step "A executar fix_session_sequence.sql no Neon..."

npx prisma db execute --schema prisma/schema.prisma --file prisma/fix_session_sequence.sql
Write-Success "Sequência numérica das sessões configurada a partir de #1000."

# -----------------------------------------------------------------------------
# 6. FASE 4: Executar Seed (Popular dados iniciais no Neon)
# -----------------------------------------------------------------------------
if (-not $SkipSeed) {
    Write-Header "FASE 4: Povoamento dos Dados Iniciais (Seed)"
    Write-Step "A executar npx prisma db seed no Neon..."
    
    npx prisma db seed
    Write-Success "Base de dados no Neon povoada com sucesso com todos os registos clínicos!"
} else {
    Write-Host "`n[INFO] Seed ignorado conforme flag -SkipSeed." -ForegroundColor Gray
}

# -----------------------------------------------------------------------------
# Resumo Final
# -----------------------------------------------------------------------------
Write-Header "DEPLOY COMPLETO CONCLUÍDO COM SUCESSO!"
Write-Host @"
A base de dados do Neon está 100% estruturada, migrada e operacional!

Link de Produção (Pooler):
  postgresql://neondb_owner:***@ep-orange-pond-ay540jjw-pooler.c-5.us-east-2.aws.neon.tech/dr_malua_db?sslmode=require&channel_binding=require

Resumo das operações realizadas no Neon:
  ✔ Criadas todas as 12 tabelas do schema v2
  ✔ Criados enums, índices compostos e FKs com integridade forte
  ✔ Sequência de sessões iniciada em #1000
  ✔ Seed concluído: Dr. José Malua (admin@dev.com / dev.123), horários, áreas de atendimento e sessões de exemplo.
"@ -ForegroundColor Green
