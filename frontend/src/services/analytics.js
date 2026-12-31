import { formatShortDay } from './formatters';

/**
 * Computes 7-day percentage change strictly from actual createdTime timestamps.
 * Returns null if there are no records in the previous 7-day window (no invented stats).
 */
function computeSevenDayChange(items, nowMs) {
  const dayMs = 24 * 60 * 60 * 1000;
  const currentStart = nowMs - 7 * dayMs;
  const previousStart = nowMs - 14 * dayMs;

  let currentCount = 0;
  let previousCount = 0;

  for (const item of items) {
    if (!item.createdTime) continue;
    const t = new Date(item.createdTime).getTime();
    if (Number.isNaN(t)) continue;
    if (t >= currentStart && t <= nowMs) {
      currentCount += 1;
    } else if (t >= previousStart && t < currentStart) {
      previousCount += 1;
    }
  }

  if (previousCount === 0) return null;
  return Math.round(((currentCount - previousCount) / previousCount) * 100);
}

/**
 * Computes average score delta over the last 7 days vs previous 7 days, only if both windows have scored leads.
 */
function computeScoreChange(leads, nowMs) {
  const dayMs = 24 * 60 * 60 * 1000;
  const currentStart = nowMs - 7 * dayMs;
  const previousStart = nowMs - 14 * dayMs;

  const currentScores = [];
  const previousScores = [];

  for (const lead of leads) {
    if (lead.leadScore === null || !lead.createdTime) continue;
    const t = new Date(lead.createdTime).getTime();
    if (Number.isNaN(t)) continue;
    if (t >= currentStart && t <= nowMs) {
      currentScores.push(lead.leadScore);
    } else if (t >= previousStart && t < currentStart) {
      previousScores.push(lead.leadScore);
    }
  }

  if (currentScores.length === 0 || previousScores.length === 0) return null;
  const currentAvg = currentScores.reduce((a, b) => a + b, 0) / currentScores.length;
  const previousAvg = previousScores.reduce((a, b) => a + b, 0) / previousScores.length;
  if (previousAvg === 0) return null;

  return Math.round(((currentAvg - previousAvg) / previousAvg) * 100);
}

export function buildLeadAnalytics(leads) {
  const nowMs = Date.now();
  const totalLeads = leads.length;

  const hotLeads = leads.filter((l) => l.category === 'HOT');
  const warmLeads = leads.filter((l) => l.category === 'WARM');
  const coldLeads = leads.filter((l) => l.category === 'COLD');
  const unknownLeads = leads.filter(
    (l) => !['HOT', 'WARM', 'COLD'].includes(l.category)
  );

  const scoredLeads = leads.filter((l) => typeof l.leadScore === 'number');
  const avgScore =
    scoredLeads.length > 0
      ? Math.round((scoredLeads.reduce((sum, l) => sum + l.leadScore, 0) / scoredLeads.length) * 10) / 10
      : null;

  const summary = {
    total: {
      value: totalLeads,
      changePercent: computeSevenDayChange(leads, nowMs)
    },
    hot: {
      value: hotLeads.length,
      changePercent: computeSevenDayChange(hotLeads, nowMs),
      sharePercent: totalLeads > 0 ? Math.round((hotLeads.length / totalLeads) * 100) : null
    },
    warm: {
      value: warmLeads.length,
      changePercent: computeSevenDayChange(warmLeads, nowMs),
      sharePercent: totalLeads > 0 ? Math.round((warmLeads.length / totalLeads) * 100) : null
    },
    cold: {
      value: coldLeads.length,
      changePercent: computeSevenDayChange(coldLeads, nowMs),
      sharePercent: totalLeads > 0 ? Math.round((coldLeads.length / totalLeads) * 100) : null
    },
    averageScore: {
      value: avgScore,
      scoredCount: scoredLeads.length,
      changePercent: computeScoreChange(leads, nowMs)
    }
  };

  // 1. Leads by category
  const categoryBreakdown = [
    { name: 'HOT', count: hotLeads.length, fill: '#E11D48' },
    { name: 'WARM', count: warmLeads.length, fill: '#D97706' },
    { name: 'COLD', count: coldLeads.length, fill: '#2563EB' }
  ];
  if (unknownLeads.length > 0) {
    categoryBreakdown.push({ name: 'OTHER', count: unknownLeads.length, fill: '#64748B' });
  }

  // 2. Lead score distribution (1-20, 21-40, 41-60, 61-80, 81-100)
  const scoreBuckets = [
    { range: '0–20', min: 0, max: 20, count: 0, isHotZone: false },
    { range: '21–40', min: 21, max: 40, count: 0, isHotZone: false },
    { range: '41–60', min: 41, max: 60, count: 0, isHotZone: false },
    { range: '61–79', min: 61, max: 79, count: 0, isHotZone: false },
    { range: '80–100', min: 80, max: 100, count: 0, isHotZone: true }
  ];

  for (const lead of scoredLeads) {
    const bucket = scoreBuckets.find(
      (b) => lead.leadScore >= b.min && lead.leadScore <= b.max
    );
    if (bucket) bucket.count += 1;
  }

  // 3. Leads received over time (grouped by UTC/local calendar date)
  const timelineMap = new Map();
  for (const lead of leads) {
    if (!lead.createdTime) continue;
    const dateObj = new Date(lead.createdTime);
    if (Number.isNaN(dateObj.getTime())) continue;
    const isoDay = dateObj.toISOString().slice(0, 10);
    if (!timelineMap.has(isoDay)) {
      timelineMap.set(isoDay, {
        isoDay,
        label: formatShortDay(dateObj.toISOString()),
        total: 0,
        hot: 0,
        warm: 0,
        cold: 0
      });
    }
    const entry = timelineMap.get(isoDay);
    entry.total += 1;
    if (lead.category === 'HOT') entry.hot += 1;
    else if (lead.category === 'WARM') entry.warm += 1;
    else if (lead.category === 'COLD') entry.cold += 1;
  }

  const leadsOverTime = Array.from(timelineMap.values()).sort((a, b) =>
    a.isoDay.localeCompare(b.isoDay)
  );

  // 4. Lead conversion funnel (ONLY if conversion-stage data exists in Airtable records)
  const stageMap = new Map();
  for (const lead of leads) {
    if (lead.stage) {
      stageMap.set(lead.stage, (stageMap.get(lead.stage) || 0) + 1);
    }
  }
  const hasConversionStageData = stageMap.size > 0;
  const conversionFunnel = Array.from(stageMap.entries())
    .map(([stage, count]) => ({ stage, count }))
    .sort((a, b) => b.count - a.count);

  return {
    summary,
    categoryBreakdown,
    scoreDistribution: scoreBuckets,
    leadsOverTime,
    hasConversionStageData,
    conversionFunnel
  };
}
