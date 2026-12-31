import { AlertCircle, Database, RefreshCw, Terminal } from 'lucide-react';

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 rounded-xl border border-slate-200/80 bg-white p-5"
          >
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-16 rounded bg-slate-200" />
            <div className="mt-3 h-2.5 w-28 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-72 rounded-xl border border-slate-200/80 bg-white lg:col-span-2" />
        <div className="h-72 rounded-xl border border-slate-200/80 bg-white" />
      </div>
      <div className="h-96 rounded-xl border border-slate-200/80 bg-white" />
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  const isConfigMissing = error?.code === 'AIRTABLE_NOT_CONFIGURED';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-card">
      <div className="mx-auto max-w-xl text-center">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${
            isConfigMissing
              ? 'bg-indigo-50 text-indigo-600'
              : 'bg-rose-50 text-rose-600'
          }`}
        >
          {isConfigMissing ? (
            <Database className="h-6 w-6" />
          ) : (
            <AlertCircle className="h-6 w-6" />
          )}
        </div>

        <h2 className="mt-4 text-lg font-semibold text-slate-900">
          {isConfigMissing
            ? 'Connect your Airtable Base to Load Leads'
            : 'Unable to Load Lead Data'}
        </h2>
        <p className="mt-2 text-sm text-slate-600">{error?.message}</p>

        {isConfigMissing && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-700">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <Terminal className="h-4 w-4 text-indigo-600" />
              Quick Backend Setup
            </div>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 leading-relaxed">
              <li>
                Copy <code className="rounded bg-white px-1.5 py-0.5 font-mono text-indigo-700 border border-slate-200">backend/.env.example</code> to{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-indigo-700 border border-slate-200">backend/.env</code>.
              </li>
              <li>
                Set <code className="font-mono font-semibold">AIRTABLE_PAT</code>,{' '}
                <code className="font-mono font-semibold">AIRTABLE_BASE_ID</code>, and{' '}
                <code className="font-mono font-semibold">AIRTABLE_TABLE_NAME=Table 1</code>.
              </li>
              <li>Restart the Express backend server and click Retry Connection below.</li>
            </ol>
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <RefreshCw className="h-4 w-4" />
            Retry Connection
          </button>
        </div>
      </div>
    </div>
  );
}
