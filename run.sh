#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Encerra o backend automaticamente ao dar Ctrl+C
cleanup() {
  echo ""
  echo "Encerrando servidores..."
  if [ -n "$BACK_PID" ]; then
    kill "$BACK_PID" 2>/dev/null || true
  fi
  exit 0
}
trap cleanup INT TERM

echo "=== 1/2 Preparando Backend (FastAPI + IA Nutricional) ==="
cd "$ROOT_DIR/backend"

if [ ! -d ".venv" ]; then
  echo "Criando ambiente virtual (.venv)..."
  python3 -m venv .venv
fi

source .venv/bin/activate
pip install -q -r requirements.txt

echo "Subindo API em http://localhost:8000 ..."
uvicorn api_tpm:app --reload --host 0.0.0.0 --port 8000 &
BACK_PID=$!

echo "=== 2/2 Preparando Frontend (React/Vite) ==="
cd "$ROOT_DIR"

if [ ! -d "node_modules" ]; then
  echo "Instalando dependências do frontend..."
  npm install
fi

echo "Subindo Frontend..."
npm run dev