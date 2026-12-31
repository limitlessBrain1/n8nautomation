import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  X
} from 'lucide-react';
import CategoryBadge from './CategoryBadge';
import ScoreIndicator from './ScoreIndicator';
import { formatDate } from '../services/formatters';

const CATEGORY_FILTERS = ['ALL', 'HOT', 'WARM', 'COLD'];

export default function LeadsTable({
  leads,
  selectedCategory,
  onSelectCategory,
  onSelectLead,
  pageSizeDefault = 10
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState('date-desc'); // date-desc | score-desc | score-asc
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizeDefault);

  // Reset to page 1 whenever filters or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, sortMode, pageSize]);

  const categoryCounts = useMemo(() => {
    return {
      ALL: leads.length,
      HOT: leads.filter((l) => l.category === 'HOT').length,
      WARM: leads.filter((l) => l.category === 'WARM').length,
      COLD: leads.filter((l) => l.category === 'COLD').length
    };
  }, [leads]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = leads.filter((lead) => {
      if (selectedCategory !== 'ALL' && lead.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered];
    if (sortMode === 'score-desc') {
      sorted.sort((a, b) => (b.leadScore ?? -1) - (a.leadScore ?? -1));
    } else if (sortMode === 'score-asc') {
      sorted.sort((a, b) => (a.leadScore ?? 999) - (b.leadScore ?? 999));
    } else {
      sorted.sort((a, b) => {
        const tA = a.createdTime ? new Date(a.createdTime).getTime() : 0;
        const tB = b.createdTime ? new Date(b.createdTime).getTime() : 0;
        return tB - tA;
      });
    }

    return sorted;
  }, [leads, searchQuery, selectedCategory, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLeads = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, safePage, pageSize]);

  const toggleScoreSort = () => {
    setSortMode((prev) => {
      if (prev === 'score-desc') return 'score-asc';
      if (prev === 'score-asc') return 'date-desc';
      return 'score-desc';
    });
  };

  const hasActiveFilters = searchQuery.trim() !== '' || selectedCategory !== 'ALL';

  return (
    <section
      aria-label="Lead management table"
      className="rounded-xl border border-slate-200/80 bg-white shadow-card"
    >
      {/* Toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Lead Pipeline</h2>
          <p className="text-xs text-slate-500">
            Click any lead row to inspect full AI qualification reasoning and take action.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, or phone..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 sm:w-64"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {CATEGORY_FILTERS.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}{' '}
                  <span className="ml-0.5 text-[11px] font-normal text-slate-400 tabular-nums">
                    ({categoryCounts[cat]})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort selector */}
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value)}
            aria-label="Sort leads"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
          >
            <option value="date-desc">Sort: Newest First</option>
            <option value="score-desc">Sort: Lead Score (High → Low)</option>
            <option value="score-asc">Sort: Lead Score (Low → High)</option>
          </select>
        </div>
      </div>

      {/* Table or Empty State */}
      {filteredAndSorted.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
            <Inbox className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-slate-900">
            {leads.length === 0 ? 'No leads found in Airtable' : 'No leads match your filters'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500">
            {leads.length === 0
              ? 'Once your n8n workflow captures and scores incoming customer leads into Airtable, they will appear here automatically.'
              : 'Try adjusting your search query or switching the category filter.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onSelectCategory('ALL');
              }}
              className="mt-4 inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5">Customer Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Email</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Phone</th>
                  <th className="min-w-[200px] px-4 py-3.5">Customer Message</th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    <button
                      type="button"
                      onClick={toggleScoreSort}
                      className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900"
                    >
                      Lead Score
                      {sortMode === 'score-desc' ? (
                        <ArrowDown className="h-3.5 w-3.5 text-indigo-600" />
                      ) : sortMode === 'score-asc' ? (
                        <ArrowUp className="h-3.5 w-3.5 text-indigo-600" />
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">Category</th>
                  <th className="min-w-[190px] px-4 py-3.5">AI Reason</th>
                  <th className="min-w-[190px] px-4 py-3.5">Recommended Action</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Created Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {paginatedLeads.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => onSelectLead(lead)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectLead(lead);
                      }
                    }}
                    className="cursor-pointer transition-colors hover:bg-indigo-50/40 focus:bg-indigo-50/40 focus:outline-none"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {lead.name || 'Unnamed Lead'}
                        </span>
                        {lead.contacted && (
                          <span
                            title="Marked as contacted"
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200"
                          >
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            Contacted
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {lead.email || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600 tabular-nums">
                      {lead.phone || '—'}
                    </td>
                    <td className="max-w-[220px] px-4 py-3.5 text-slate-600">
                      <p className="truncate" title={lead.message}>
                        {lead.message || '—'}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <ScoreIndicator score={lead.leadScore} compact />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <CategoryBadge category={lead.category} />
                    </td>
                    <td className="max-w-[210px] px-4 py-3.5 text-slate-600">
                      <p className="truncate" title={lead.reason}>
                        {lead.reason || '—'}
                      </p>
                    </td>
                    <td className="max-w-[210px] px-4 py-3.5 text-slate-700 font-medium">
                      <p className="truncate" title={lead.recommendedAction}>
                        {lead.recommendedAction || '—'}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-500 tabular-nums">
                      {formatDate(lead.createdTime)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 px-5 py-3.5 text-xs text-slate-500 sm:flex-row">
            <div className="flex items-center gap-3">
              <span>
                Showing{' '}
                <span className="font-semibold text-slate-800 tabular-nums">
                  {(safePage - 1) * pageSize + 1}
                </span>
                –
                <span className="font-semibold text-slate-800 tabular-nums">
                  {Math.min(safePage * pageSize, filteredAndSorted.length)}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-slate-800 tabular-nums">
                  {filteredAndSorted.length}
                </span>{' '}
                leads
              </span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                aria-label="Rows per page"
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
              >
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="px-2 font-medium text-slate-700 tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
