import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <div
      className={`rounded-xl border border-slate-200/80 bg-white p-5 shadow-card ${className}`}
    >
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      {label && <p className="mb-1 font-semibold text-slate-800">{label}</p>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color || entry.payload?.fill || '#4F46E5' }}
            />
            {entry.name || entry.payload?.name || entry.payload?.stage}
          </span>
          <span className="font-semibold text-slate-900 tabular-nums">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 text-center text-xs text-slate-500">
      {message}
    </div>
  );
}

export default function LeadCharts({ analytics, totalLeads }) {
  const {
    categoryBreakdown,
    scoreDistribution,
    leadsOverTime,
    hasConversionStageData,
    conversionFunnel
  } = analytics;

  const hasData = totalLeads > 0;
  const hasScoredData = scoreDistribution.some((b) => b.count > 0);

  return (
    <section aria-label="Lead analytics charts" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Leads Received Over Time */}
        <ChartCard
          title="Leads Received Over Time"
          subtitle="Daily lead intake volume based on Airtable createdTime"
          className="lg:col-span-2"
        >
          {!hasData || leadsOverTime.length === 0 ? (
            <EmptyChart message="No lead timestamps available yet." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={leadsOverTime}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="leadVolumeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total Leads"
                    stroke="#4F46E5"
                    strokeWidth={2}
                    fill="url(#leadVolumeFill)"
                    activeDot={{ r: 4, strokeWidth: 0, fill: '#4F46E5' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        {/* Leads by Category */}
        <ChartCard
          title="Leads by Category"
          subtitle="AI qualification split across HOT, WARM, and COLD"
        >
          {!hasData ? (
            <EmptyChart message="No categorized leads available yet." />
          ) : (
            <div className="flex h-64 flex-col justify-between">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={3}
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4 border-t border-slate-100 pt-3">
                {categoryBreakdown.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-1.5 text-xs">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.fill }}
                    />
                    <span className="font-medium text-slate-600">{entry.name}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {entry.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Bottom Chart Row */}
      <div
        className={`grid grid-cols-1 gap-6 ${
          hasConversionStageData ? 'lg:grid-cols-2' : ''
        }`}
      >
        {/* Lead Score Distribution */}
        <ChartCard
          title="Lead Score Distribution"
          subtitle="Score histogram (80–100 marks n8n HOT email qualification threshold)"
        >
          {!hasData || !hasScoredData ? (
            <EmptyChart message="No scored leads available yet." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={scoreDistribution}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="range"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Leads" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {scoreDistribution.map((entry) => (
                      <Cell
                        key={entry.range}
                        fill={entry.isHotZone ? '#4F46E5' : '#93C5FD'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        {/* Conversion Funnel (rendered ONLY if Airtable contains actual stage data) */}
        {hasConversionStageData && (
          <ChartCard
            title="Lead Conversion Funnel"
            subtitle="Actual stage distribution from Airtable conversion fields"
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={conversionFunnel}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="stage"
                    width={100}
                    tick={{ fontSize: 11, fill: '#334155' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Leads" fill="#2563EB" radius={[0, 6, 6, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        )}
      </div>
    </section>
  );
}
