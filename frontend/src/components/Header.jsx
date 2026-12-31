import { Bell, Menu, RefreshCw, X } from 'lucide-react';
import { formatDateTime } from '../services/formatters';

const TAB_META = {
  overview: {
    title: 'Lead Intelligence Overview',
    subtitle: 'Real-time AI lead qualification metrics, analytics, and priority queue.'
  },
  leads: {
    title: 'Leads Pipeline',
    subtitle: 'Search, filter, sort, and review every lead analyzed by your n8n workflow.'
  },
  analytics: {
    title: 'Lead Analytics',
    subtitle: 'Category breakdown, AI score distribution, and intake volume from Airtable.'
  },
  integrations: {
    title: 'Workflow & Integrations',
    subtitle: 'Airtable data connection and optional n8n webhook notification status.'
  }
};

export default function Header({
  activeTab,
  onOpenMobileMenu,
  syncedAt,
  refreshing,
  onRefresh,
  liveNotification,
  onDismissNotification
}) {
  const meta = TAB_META[activeTab] || TAB_META.overview;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
              {meta.title}
            </h1>
            <p className="hidden text-xs text-slate-500 sm:block">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {syncedAt && (
            <span className="hidden text-xs text-slate-500 md:inline-block">
              Last synced: <span className="font-medium text-slate-700">{formatDateTime(syncedAt)}</span>
            </span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-indigo-600' : 'text-slate-500'}`} />
            {refreshing ? 'Syncing...' : 'Sync Airtable'}
          </button>
        </div>
      </div>

      {/* Real-time n8n notification banner */}
      {liveNotification && (
        <div className="border-t border-indigo-100 bg-indigo-50/90 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-medium text-indigo-900">
              <Bell className="h-4 w-4 text-indigo-600 shrink-0" />
              <span>
                New lead notification received from n8n:{' '}
                <span className="font-semibold">
                  {liveNotification.leads?.map((l) => l.name || l.email || 'Lead').join(', ')}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={onDismissNotification}
              className="rounded p-1 text-indigo-600 hover:bg-indigo-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
