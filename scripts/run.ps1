# Cursor Workshop Istanbul — Windows PowerShell ile ortamı başlatma
# Kullanım: .\scripts\run.ps1 db   veya   .\scripts\run.ps1 dev

param([string]$Action = "")

$RootDir = Split-Path $PSScriptRoot -Parent
Set-Location $RootDir

switch ($Action) {
  "db" {
    Write-Host "PostgreSQL başlatılıyor (Docker)..."
    docker-compose up -d db
    Write-Host "DB hazır. Bağlantı: localhost:5432, user=workshop, db=workshop_db"
  }
  "dev" {
    Write-Host "Sadece DB başlatılıyor..."
    docker-compose up -d db
    Write-Host ""
    Write-Host "Backend ve Frontend'i Cursor'da iki ayrı terminalde çalıştır:"
    Write-Host "  Terminal 1: cd backend; go run ./cmd/main.go"
    Write-Host "  Terminal 2: cd frontend; npm run dev"
  }
  default {
    Write-Host "Kullanım: .\scripts\run.ps1 db   veya   .\scripts\run.ps1 dev"
    Write-Host "  db   — Sadece PostgreSQL'i Docker ile başlat"
    Write-Host "  dev  — DB başlat, backend/frontend komutlarını göster"
  }
}
