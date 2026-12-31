export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

export function formatShortDay(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric'
  }).format(date);
}

export function getCategoryStyles(category) {
  switch (category) {
    case 'HOT':
      return {
        badge: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/10',
        dot: 'bg-rose-500',
        bar: 'bg-rose-500',
        color: '#E11D48'
      };
    case 'WARM':
      return {
        badge: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/10',
        dot: 'bg-amber-500',
        bar: 'bg-amber-500',
        color: '#D97706'
      };
    case 'COLD':
      return {
        badge: 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-600/10',
        dot: 'bg-blue-500',
        bar: 'bg-blue-500',
        color: '#2563EB'
      };
    default:
      return {
        badge: 'bg-slate-100 text-slate-600 border-slate-200 ring-slate-500/10',
        dot: 'bg-slate-400',
        bar: 'bg-slate-400',
        color: '#64748B'
      };
  }
}

export function getScoreBarColor(score) {
  if (score === null || score === undefined) return 'bg-slate-300';
  if (score >= 80) return 'bg-indigo-600';
  if (score >= 50) return 'bg-blue-500';
  return 'bg-slate-400';
}
