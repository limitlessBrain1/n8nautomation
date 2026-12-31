import {
  Activity,
  Bot,
  CheckCircle2,
  Database,
  Mail,
  Webhook,
  Workflow
} from 'lucide-react';
import { formatDateTime } from '../services/formatters';
import { getWebhookDisplayUrl } from '../services/api';

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Webhook Intake',
    desc: 'Receives incoming customer lead form details.',
    icon: Webhook
  },
  {
    step: '02',
    title: 'Ollama AI (llama3.2:3b)',
    desc: 'Analyzes intent, urgency, and fit to produce category, reason, and action.',
    icon: Bot
  },
  {
    step: '03',
    title: 'JS Lead Scoring',
    desc: 'Calculates normalized lead score from 1 to 100.',
    icon: Activity
  },
  {
    step: '04',
    title: 'Airtable Sync',
    desc: 'Stores structured records in Base "AI Lead Management" (Table 1).',
    icon: Database
  },
  {
    step: '05',
    title: 'HOT Threshold Check',
    desc: 'IF node verifies Category = HOT and Score >= 80.',
    icon: Workflow
  },
  {
    step: '06',
    title: 'Gmail Alert',
    desc: 'Sends instant email notifications for qualifying HOT leads.',
    icon: Mail
  }
];

export default function IntegrationsPage({ integrationStatus }) {
  const airtableOk = Boolean(integrationStatus?.airtableConfigured);
  const n8nConfigured = Boolean(integrationStatus?.n8nWebhookConfigured);
  const recentEvents = integrationStatus?.recentEvents || [];

  return (
    <div className="space-y-6">
      {/* Status Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Airtable Backend Proxy</span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                airtableOk
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {airtableOk ? 'Connected' : 'Pending Credentials'}
            </span>
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Table: {integrationStatus?.airtableTableName || 'Table 1'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Personal Access Token stays strictly on the Express backend.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">n8n Outbound Webhook</span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                n8nConfigured
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {n8nConfigured ? 'Configured' : 'Optional / Unset'}
            </span>
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900">
            N8N_WEBHOOK_URL
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Configurable in <code className="font-mono">backend/.env</code> without exposing URLs to the client.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Live SSE Stream</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 border border-blue-200">
              Active
            </span>
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900 tabular-nums">
            {integrationStatus?.connectedDashboardClients ?? 1} active client(s)
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Receives instant push updates when n8n posts to{' '}
            <code className="font-mono">POST /api/webhooks/n8n</code>.
          </p>
        </div>
      </div>

      {/* Existing n8n Workflow Architecture */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-card">
        <h2 className="text-base font-semibold text-slate-900">
          Automated Lead Qualification Architecture
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Your existing n8n workflow remains untouched. This CRM reads directly from Airtable via the secure Express API.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PIPELINE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-wider text-indigo-600">
                    STEP {item.step}
                  </span>
                  <Icon className="h-4 w-4 text-slate-500" />
                </div>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional n8n Inbound Notification Endpoint */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-card">
        <h2 className="text-base font-semibold text-slate-900">
          Optional Real-Time n8n Webhook Listener
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          If you want the dashboard to auto-refresh immediately when a new lead finishes your n8n flow, add an optional HTTP Request node at the end of your workflow pointing to:
        </p>
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-800 break-all">
          POST {getWebhookDisplayUrl()}
        </div>

        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recent Webhook Events
          </h3>
          {recentEvents.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              No webhook events received during this server session.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {recentEvents.slice(0, 5).map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between px-4 py-2.5 text-xs"
                >
                  <span className="font-medium text-slate-800">{ev.type}</span>
                  <span className="text-slate-500">{formatDateTime(ev.receivedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
