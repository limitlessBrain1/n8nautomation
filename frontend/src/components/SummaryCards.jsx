import {
  Flame,
  Gauge,
  Snowflake,
  Sun,
  TrendingDown,
  TrendingUp,
  Users
} from 'lucide-react';

function ChangePill({ changePercent }) {
  if (changePercent === null || changePercent === undefined) {
    return null;
  }

  const isPositive = changePercent > 0;
  const isZero = changePercent === 0;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
        isZero
          ? 'bg-slate-100 text-slate-600'
          : isPositive
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-rose-50 text-rose-700'
      }`}
    >
      {!isZero &&
        (isPositive ? (
          <TrendingUp className="h-3 w-3" />
        ) : (
          <TrendingDown className="h-3 w-3" />
        ))}
      {isPositive ? `+${changePercent}%` : `${changePercent}%`} 7d
    </span>
  );
}

export default function SummaryCards({ summary, activeCategory, onFilterCategory }) {
  const cards = [
    {
      id: 'ALL',
      title: 'Total Leads',
      value: summary.total.value,
      changePercent: summary.total.changePercent,
      subtitle: 'Synced from Airtable',
      icon: Users,
      iconBg: 'bg-indigo-50 text-indigo-600',
      ringActive: activeCategory === 'ALL'
    },
    {
      id: 'HOT',
      title: 'HOT Leads',
      value: summary.hot.value,
      changePercent: summary.hot.changePercent,
      subtitle:
        summary.hot.sharePercent !== null
          ? `${summary.hot.sharePercent}% of total leads`
          : 'Priority follow-up',
      icon: Flame,
      iconBg: 'bg-rose-50 text-rose-600',
      ringActive: activeCategory === 'HOT'
    },
    {
      id: 'WARM',
      title: 'WARM Leads',
      value: summary.warm.value,
      changePercent: summary.warm.changePercent,
      subtitle:
        summary.warm.sharePercent !== null
          ? `${summary.warm.sharePercent}% of total leads`
          : 'Nurture queue',
      icon: Sun,
      iconBg: 'bg-amber-50 text-amber-600',
      ringActive: activeCategory === 'WARM'
    },
    {
      id: 'COLD',
      title: 'COLD Leads',
      value: summary.cold.value,
      changePercent: summary.cold.changePercent,
      subtitle:
        summary.cold.sharePercent !== null
          ? `${summary.cold.sharePercent}% of total leads`
          : 'Low urgency',
      icon: Snowflake,
      iconBg: 'bg-blue-50 text-blue-600',
      ringActive: activeCategory === 'COLD'
    },
    {
      id: 'SCORE',
      title: 'Average Lead Score',
      value: summary.averageScore.value !== null ? summary.averageScore.value : '—',
      changePercent: summary.averageScore.changePercent,
      subtitle:
        summary.averageScore.scoredCount > 0
          ? `Across ${summary.averageScore.scoredCount} scored leads`
          : 'No scored leads yet',
      icon: Gauge,
      iconBg: 'bg-slate-100 text-slate-700',
      ringActive: false
    }
  ];

  return (
    <section aria-label="Lead summary metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          const isFilterable = card.id !== 'SCORE' && typeof onFilterCategory === 'function';

          return (
            <div
              key={card.id}
              onClick={isFilterable ? () => onFilterCategory(card.id) : undefined}
              role={isFilterable ? 'button' : undefined}
              tabIndex={isFilterable ? 0 : undefined}
              onKeyDown={
                isFilterable
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onFilterCategory(card.id);
                      }
                    }
                  : undefined
              }
              className={`rounded-xl border bg-white p-5 shadow-card transition-all ${
                isFilterable ? 'cursor-pointer hover:border-indigo-200 hover:shadow-card-hover' : ''
              } ${
                card.ringActive
                  ? 'border-indigo-300 ring-2 ring-indigo-500/10'
                  : 'border-slate-200/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{card.title}</span>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {card.value}
                  {card.id === 'SCORE' && summary.averageScore.value !== null && (
                    <span className="ml-0.5 text-sm font-medium text-slate-400">/100</span>
                  )}
                </p>
                <ChangePill changePercent={card.changePercent} />
              </div>

              <p className="mt-1.5 text-xs text-slate-500">{card.subtitle}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
