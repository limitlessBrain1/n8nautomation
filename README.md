# AI Lead Management System

A production-style React CRM dashboard and secure Node.js/Express backend built to visualize, analyze, and manage AI-qualified leads synced from an **n8n + Ollama (`llama3.2:3b`) + Airtable** automation pipeline.

---

## Architecture Overview

```text
Customer Lead Form
       │
       ▼
n8n Webhook ──► Ollama AI (llama3.2:3b) ──► JS Lead Score (1–100) ──► Airtable ("AI Lead Management" / "Table 1")
                                                                               │
       ┌───────────────────────────────────────────────────────────────────────┘
       ▼
Express Backend Proxy (/api/leads, /api/leads/:id, /api/webhooks/n8n)
  • Keeps AIRTABLE_PAT & AIRTABLE_BASE_ID strictly on the server
  • Persists "Contacted" outreach status in backend storage
  • Streams live n8n lead notifications via Server-Sent Events (/api/events)
       │
       ▼
React + Vite + Tailwind + Recharts CRM Dashboard
```

### Existing n8n Workflow Compatibility
Your existing 6-step n8n workflow (Webhook → Ollama `llama3.2:3b` → JS Score → Airtable → IF `HOT && Score >= 80` → Gmail) continues working **unchanged**.

Optionally, you can add an HTTP Request node at the end of your n8n workflow pointing to `POST http://localhost:5000/api/webhooks/n8n` so open dashboard tabs refresh automatically when a new lead arrives.

---

## Project Structure

```text
.
├── backend/
│   ├── config/
│   │   └── env.js                # Environment loader & configuration checks
│   ├── controllers/
│   │   ├── leadsController.js    # /api/leads, /api/leads/:id, contacted toggle
│   │   └── webhookController.js  # /api/webhooks/n8n, SSE stream, integration status
│   ├── routes/
│   │   ├── leadsRoutes.js
│   │   └── integrationRoutes.js
│   ├── services/
│   │   ├── airtableService.js    # Secure Airtable API client, pagination & field mapping
│   │   ├── eventBusService.js    # Server-Sent Events pub/sub for live notifications
│   │   └── leadStatusService.js  # Backend persistence for "Mark as Contacted"
│   ├── tests/
│   │   └── api.test.js           # Automated unit & endpoint tests (node --test)
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   │   └── logo.svg
│   │   ├── components/
│   │   │   ├── CategoryBadge.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── LeadCharts.jsx
│   │   │   ├── LeadDetailModal.jsx
│   │   │   ├── LeadsTable.jsx
│   │   │   ├── ScoreIndicator.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StateFeedback.jsx
│   │   │   └── SummaryCards.jsx
│   │   ├── hooks/
│   │   │   └── useLeads.js
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx
│   │   │   └── IntegrationsPage.jsx
│   │   ├── services/
│   │   │   ├── analytics.js
│   │   │   ├── api.js
│   │   │   └── formatters.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Airtable Field Mapping

The backend connects to Base **AI Lead Management**, Table **Table 1** (configured via `.env`) and maps your exact Airtable columns:

| Airtable Field Name | Dashboard Field | Notes |
| --- | --- | --- |
| `Name` | Customer Name | Trimmed string |
| `email` | Email | Supports `email` or `Email` |
| `Phone` | Phone | Trimmed string |
| `Message` | Customer Message | Full message visible in detail drawer |
| `Lead Score` | Lead Score | Numeric 0–100 |
| `Category` | Category | Normalized to `HOT`, `WARM`, `COLD` |
| `Reason` | AI Reason | AI qualification reasoning |
| `Recomanded Action` | Recommended Action | Also supports `Recommended Action` fallback |
| `createdTime` | Created Date | Airtable record creation timestamp |

---

## Setup Instructions

### 1. Configure Backend Environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` with your real Airtable credentials (never commit `.env`):

```env
PORT=5000
FRONTEND_ORIGIN=http://localhost:5173

AIRTABLE_PAT=pat_your_personal_access_token
AIRTABLE_BASE_ID=app_your_base_id
AIRTABLE_TABLE_NAME=Table 1

# Optional
N8N_WEBHOOK_URL=
N8N_WEBHOOK_SECRET=
```

> **Where to find your Airtable credentials:**
> - **AIRTABLE_PAT**: Create a Personal Access Token at https://airtable.com/create/tokens with `data.records:read` scope on your **AI Lead Management** base.
> - **AIRTABLE_BASE_ID**: Open your Airtable base in the browser; the URL starts with `https://airtable.com/appXXXXXXXXXXXXXX/...` — `app...` is your Base ID.

### 2. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Run in Development

Open two terminals:

**Terminal 1 (Backend API on port 5000):**
```bash
cd backend
npm run dev
```

**Terminal 2 (Frontend Vite dev server on port 5173):**
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests directly to `http://localhost:5000`.

### 4. Run Backend Tests & Frontend Production Build

```bash
# Run backend tests
cd backend
npm test

# Build frontend for production
cd ../frontend
npm run build
```

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check & Airtable configuration status |
| `GET` | `/api/leads` | Fetches all leads from Airtable (with pagination) + persisted contacted status |
| `GET` | `/api/leads/:id` | Fetches a single lead by Airtable record ID |
| `PATCH` | `/api/leads/:id/contact` | Persists `{ contacted: true/false }` in `backend/data/lead-statuses.json` |
| `GET` | `/api/integrations/status` | Non-sensitive Airtable & n8n integration status |
| `POST` | `/api/webhooks/n8n` | Optional inbound webhook for real-time n8n lead notifications |
| `GET` | `/api/events` | Server-Sent Events stream for live dashboard updates |
