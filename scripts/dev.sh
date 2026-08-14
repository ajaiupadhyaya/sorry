#!/bin/bash
set -e
cd "$(dirname "$0")/.."

echo "Starting Smart Outreach Dashboard (local dev)"
echo ""

# Start Postgres if Docker is available
if command -v docker &>/dev/null && docker info &>/dev/null 2>&1; then
  echo "Starting PostgreSQL..."
  docker compose up -d postgres
  sleep 3
fi

echo ""
echo "Backend: cd backend && source .venv/bin/activate && uvicorn app.main:app --reload --port 8000"
echo "Frontend: cd frontend && npm run dev"
echo ""
echo "Open http://localhost:5173 when both are running."
echo ""
