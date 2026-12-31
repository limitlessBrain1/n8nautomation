# Production Deployment Guide

Deploy **AI Lead Management System** across:
- **GitHub**: Source code (`https://github.com/limitlessBrain1/n8nautomation`)
- **Render**: Node.js + Express backend (`backend/`)
- **Vercel**: React + Vite frontend (`frontend/`)

---

## Architecture & What Works in the Cloud

| Component | Where it Runs | Cloud Behavior |
| --- | --- | --- |
| React Dashboard UI | Vercel | Always online; communicates only with your Render backend. |
| Express API Proxy | Render | Reads/fetches leads securely from Airtable using server env vars. |
| Airtable (`AI Lead Management` / `Table 1`) | Airtable Cloud | Source of truth for all dashboard metrics, charts, and leads. |
| n8n + Ollama (`llama3.2:3b`) + Gmail | Local PC (unless self-hosted) | **Dashboard still works 100% without them.** Only *new* lead intake/AI scoring requires n8n + Ollama to be running. |

> **Note on Render Free Tier Storage:** The **Mark as Contacted** status is persisted to `backend/data/lead-statuses.json` on the backend server. On Render's free tier, local disk resets on redeploys/restarts. Existing Airtable columns remain untouched.

---

## Step 1: Initialize Git & Push to GitHub (PowerShell)

Run these commands from `C:\Users\vaish\OneDrive\Desktop\n8nautomation` **only after reviewing `git status`** to confirm `.env`, `node_modules/`, `dist/`, and `backend/data/` are ignored:

```powershell
cd C:\Users\vaish\OneDrive\Desktop\n8nautomation

git init
git branch -M main
git remote add origin https://github.com/limitlessBrain1/n8nautomation.git

# Verify no .env, node_modules, or data files appear in untracked files
git status

git add .
git status
git commit -m "Prepare AI Lead Management System for Render and Vercel deployment"
git push -u origin main
```

If `git remote add origin` says the remote already exists, update it with:
```powershell
git remote set-url origin https://github.com/limitlessBrain1/n8nautomation.git
```

---

## Step 2: Deploy Backend to Render (Web Service)

You can either deploy using the included `render.yaml` Blueprint or manually create a **Web Service** in Render:

1. Open [Render Dashboard](https://dashboard.render.com) → **New +** → **Web Service**.
2. Connect your GitHub repository `limitlessBrain1/n8nautomation`.
3. Configure these exact service settings:
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Add these **Environment Variables** in Render (copy values from your local `backend/.env` without committing them):

| Variable | Value | Required |
| --- | --- | --- |
| `NODE_ENV` | `production` | Yes |
| `AIRTABLE_PAT` | Your Airtable Personal Access Token | Yes |
| `AIRTABLE_BASE_ID` | Your Airtable Base ID (`app...`) | Yes |
| `AIRTABLE_TABLE_NAME` | `Table 1` | Yes |
| `FRONTEND_ORIGIN` | `http://localhost:5173` (update after Step 3 with your Vercel URL!) | Yes |
| `N8N_WEBHOOK_URL` | Leave blank unless triggering n8n from backend | Optional |
| `N8N_WEBHOOK_SECRET` | Optional shared secret for `POST /api/webhooks/n8n` | Optional |

5. Deploy and copy your Render URL, e.g.:
   `https://ai-lead-management-backend.onrender.com`
6. Verify `/api/health` in your browser:
   `https://ai-lead-management-backend.onrender.com/api/health`
   It should return `"status": "ok"` and `"airtableConfigured": true`.

---

## Step 3: Deploy Frontend to Vercel

1. Open [Vercel Dashboard](https://vercel.com/new) → **Import Project** → select `limitlessBrain1/n8nautomation`.
2. Configure these exact project settings:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add this **Environment Variable** in Vercel:

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://your-render-service.onrender.com/api` |

4. Click **Deploy** and copy your live Vercel URL, e.g.:
   `https://ai-lead-management.vercel.app`

---

## Step 4: Update Render `FRONTEND_ORIGIN` for CORS

1. Go back to Render → your backend service → **Environment**.
2. Update `FRONTEND_ORIGIN` to allow both your Vercel production site and local dev:
   ```text
   https://ai-lead-management.vercel.app,http://localhost:5173
   ```
   *(If you also want Vercel preview URLs to work, you can include `https://*.vercel.app` in the comma-separated list.)*
3. Save changes (Render will redeploy automatically with the updated CORS origin).

---

## Step 5: Verify Production Deployment

1. Open your Vercel URL and confirm:
   - Summary KPI cards load real totals from Airtable.
   - Recharts charts render with live Airtable data.
   - Search, filter (`HOT`/`WARM`/`COLD`), sort, pagination, and Lead Detail modal work.
   - Browser DevTools **Network** tab shows requests going to `https://your-render-service.onrender.com/api/leads` with status `200` and zero CORS errors.
   - Browser source / env contains **no** `AIRTABLE_PAT` or `AIRTABLE_BASE_ID`.
2. Confirm local development still works identically:
   ```powershell
   # Terminal 1
   cd C:\Users\vaish\OneDrive\Desktop\n8nautomation\backend
   npm run dev

   # Terminal 2
   cd C:\Users\vaish\OneDrive\Desktop\n8nautomation\frontend
   npm run dev
   ```
