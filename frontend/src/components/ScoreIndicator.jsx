import { getScoreBarColor } from '../services/formatters';

export default function ScoreIndicator({ score, compact = false }) {
  if (score === null || score === undefined) {
    return <span className="text-xs font-medium text-slate-400">Unscored</span>;
  }

  const barColor = getScoreBarColor(score);

  return (
    <div className="flex items-center gap-2.5">
      <div className={`${compact ? 'w-14' : 'w-20'} h-2 overflow-hidden rounded-full bg-slate-100`}>
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>
      <span className="text-xs font-semibold text-slate-800 tabular-nums">
        {score}
        <span className="font-normal text-slate-400">/100</span>
      </span>
    </div>
  );
}
