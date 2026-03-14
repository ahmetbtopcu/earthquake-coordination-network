#!/bin/bash
# Cursor Workshop Istanbul — Ortamı başlatma script'i
# Kullanım: ./scripts/run.sh dev  |  ./scripts/run.sh db

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$ROOT_DIR"

case "${1:-}" in
  db)
    echo "PostgreSQL başlatılıyor (Docker)..."
    docker-compose up -d db
    echo "DB hazır. Bağlantı: localhost:5432, user=workshop, db=workshop_db"
    ;;
  dev)
    echo "Sadece DB başlatılıyor..."
    docker-compose up -d db
    echo "Backend ve Frontend'i ayrı terminallerde çalıştır:"
    echo "  Terminal 1: cd backend && go run ./cmd/main.go"
    echo "  Terminal 2: cd frontend && npm run dev"
    ;;
  *)
    echo "Kullanım: $0 {db|dev}"
    echo "  db   — Sadece PostgreSQL'i Docker ile başlat"
    echo "  dev  — DB başlat, backend/frontend komutlarını göster"
    exit 1
    ;;
esac
