# Smart Outreach Dashboard

A professional tool for managing LinkedIn and email outreach campaigns.

## Requirements

- **Python 3.11–3.13** (for backend; Python 3.14 not yet supported by some deps)
- **Node 18+** (for frontend)
- **PostgreSQL 14+** (or Docker)
- **Docker** (optional, for full stack)

## Quick Start (Local)

### 1. Start PostgreSQL

```bash
docker compose up -d postgres
```

Or use a local PostgreSQL instance (create database `outreach`).

### 2. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
cp ../.env.example .env   # edit if needed
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 4. Use the app

- Open http://localhost:5173
- Register a new account
- Import `samples/prospects_sample.csv` via **Import**
- Add templates (see `samples/templates_sample.md`)
- Add prospects manually or use the pipeline

## Quick Start (Docker)

```bash
docker compose up -d
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API docs: http://localhost:8000/docs

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret for JWT tokens |
| `ENCRYPTION_KEY` | Key for encrypting stored API keys |
| `HUNTER_API_KEY` | Hunter.io API key (optional) |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `GOOGLE_CLIENT_ID` | Gmail OAuth (optional) |
| `GOOGLE_CLIENT_SECRET` | Gmail OAuth (optional) |
| `FRONTEND_URL` | Where to redirect after Gmail OAuth |

## Features

- **Prospect database** – CSV import (incl. Sales Navigator format), manual entry, Chrome extension
- **Email finder** – Hunter.io integration (Find email button)
- **Gmail send** – Connect Gmail via OAuth, send emails directly from the dashboard
- **Message templates** – Variables: `{first_name}`, `{company}`, `{sector}`, `{my_name}`, etc.
- **Today's Queue** – Prioritized daily outreach list (respects daily limit)
- **Pipeline view** – Drag-and-drop stages, status badges
- **Quick actions** – Copy message, Email (Gmail or mailto), Mark contacted, Add note
- **Analytics** – Total prospects, by stage, contacted today / daily limit

## Sample Data

- `samples/prospects_sample.csv` – Example CSV for import
- `samples/sales_navigator_sample.csv` – Sales Navigator–style CSV
- `samples/templates_sample.md` – Example message templates

## API Documentation

When the backend is running, see:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Gmail Integration

To send emails from the dashboard:

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials) and create OAuth 2.0 credentials (Web application).
2. Add authorized redirect URI: `http://localhost:8000/api/integrations/gmail/callback`
3. Enable the Gmail API for your project.
4. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in your `.env`.
5. In the app, go to **Settings** → **Connect Gmail**.
6. After authorizing, use **Email** on prospect cards to send via Gmail.

## Chrome Extension

A minimal extension adds an **"Add to Outreach Dashboard"** button on LinkedIn profile pages.

1. Open `chrome://extensions`, enable **Developer mode**
2. Click **Load unpacked**, select the `chrome-extension` folder
3. Click the extension icon → set **API URL** (e.g. `http://localhost:8000`) and **Token**
4. Get your token: in the dashboard, go to **Settings** → **API token** → **Copy**
5. Visit a LinkedIn profile (`/in/username`) → click **Add to Outreach Dashboard**

## Database Schema

See [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) for the ER diagram. High level:

- `users` – email, password_hash, daily_outreach_limit
- `prospects` – name, company, sector, linkedin_url, email, status, queue_rank
- `companies` – name, domain, sector
- `templates` – title, category, content
- `activities` – type, prospect_id, detail
- `integration_keys` – encrypted API keys (hunter, etc.)
