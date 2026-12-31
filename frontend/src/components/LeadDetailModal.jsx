import { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Lightbulb,
  Mail,
  MessageSquare,
  Phone,
  Sparkles,
  User,
  X
} from 'lucide-react';
import CategoryBadge from './CategoryBadge';
import ScoreIndicator from './ScoreIndicator';
import { formatDateTime } from '../services/formatters';

export default function LeadDetailModal({
  lead: initialLead,
  onClose,
  getSingleLead,
  onToggleContacted
}) {
  const [lead, setLead] = useState(initialLead);
  const [syncingDetail, setSyncingDetail] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [savingContacted, setSavingContacted] = useState(false);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    setLead(initialLead);
    setActionError(null);
    if (!initialLead?.id || !getSingleLead) return;

    let cancelled = false;
    setSyncingDetail(true);
    getSingleLead(initialLead.id)
      .then((freshLead) => {
        if (!cancelled && freshLead) {
          setLead(freshLead);
        }
      })
      .catch(() => {
        // Keep initial lead data if background detail refresh fails
      })
      .finally(() => {
        if (!cancelled) setSyncingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialLead, getSingleLead]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!lead) return null;

  const handleCopy = async (text, fieldKey) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldKey);
      setTimeout(() => {
        setCopiedField((prev) => (prev === fieldKey ? null : prev));
      }, 1800);
    } catch {
      setActionError('Clipboard access was denied by the browser.');
    }
  };

  const handleToggleContacted = async () => {
    setSavingContacted(true);
    setActionError(null);
    try {
      const updated = await onToggleContacted(lead.id, !lead.contacted);
      setLead((prev) => ({
        ...prev,
        contacted: updated.contacted,
        contactedAt: updated.contactedAt
      }));
    } catch (err) {
      setActionError(
        err?.response?.data?.message || 'Unable to update contacted status in backend.'
      );
    } finally {
      setSavingContacted(false);
    }
  };

  const mailtoHref = lead.email
    ? `mailto:${encodeURIComponent(lead.email)}?subject=${encodeURIComponent(
        `Following up on your inquiry`
      )}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/35 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-detail-title"
    >
      <div
        className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 id="lead-detail-title" className="text-lg font-semibold text-slate-900">
                {lead.name || 'Unnamed Lead'}
              </h2>
              <CategoryBadge category={lead.category} />
              {lead.contacted && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Contacted
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              <span>Received {formatDateTime(lead.createdTime)}</span>
              {syncingDetail && (
                <span className="text-indigo-600 font-medium">• Syncing latest...</span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close lead profile"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!lead.email}
              onClick={() => handleCopy(lead.email, 'email')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {copiedField === 'email' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied Email
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                  Copy Email
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!lead.phone}
              onClick={() => handleCopy(lead.phone, 'phone')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {copiedField === 'phone' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied Phone
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                  Copy Phone
                </>
              )}
            </button>

            {mailtoHref ? (
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <Mail className="h-3.5 w-3.5" />
                Open Email App
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-400 cursor-not-allowed"
              >
                <Mail className="h-3.5 w-3.5" />
                No Email Available
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleContacted}
              disabled={savingContacted}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                lead.contacted
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {savingContacted
                ? 'Saving...'
                : lead.contacted
                ? 'Marked as Contacted'
                : 'Mark as Contacted'}
            </button>
          </div>

          {actionError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {actionError}
            </div>
          )}

          {/* Customer Information */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Customer Information
            </h3>
            <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <dt className="text-[11px] text-slate-500">Full Name</dt>
                  <dd className="text-sm font-medium text-slate-900">
                    {lead.name || '—'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <dt className="text-[11px] text-slate-500">Email Address</dt>
                  <dd className="truncate text-sm font-medium text-slate-900">
                    {lead.email || '—'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <dt className="text-[11px] text-slate-500">Phone Number</dt>
                  <dd className="text-sm font-medium text-slate-900 tabular-nums">
                    {lead.phone || '—'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <dt className="text-[11px] text-slate-500">Outreach Status</dt>
                  <dd className="text-sm font-medium text-slate-900">
                    {lead.contacted
                      ? `Contacted (${formatDateTime(lead.contactedAt)})`
                      : 'Pending outreach'}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {/* AI Qualification Score */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  AI-Generated Lead Score
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Calculated by n8n JavaScript scoring node (1–100 scale)
                </p>
              </div>
              <ScoreIndicator score={lead.leadScore} />
            </div>
          </div>

          {/* Original Customer Message */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
              Original Customer Message
            </div>
            <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
              {lead.message || 'No message provided.'}
            </div>
          </div>

          {/* AI Reasoning */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              AI Qualification Reasoning
            </div>
            <div className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 text-sm leading-relaxed text-slate-800">
              {lead.reason || 'No AI reasoning recorded for this lead.'}
            </div>
          </div>

          {/* Recommended Next Action */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
              Recommended Next Action
            </div>
            <div className="mt-2 rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium leading-relaxed text-slate-900 shadow-card">
              {lead.recommendedAction || 'No recommended action specified.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
