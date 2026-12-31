import SummaryCards from '../components/SummaryCards';
import LeadCharts from '../components/LeadCharts';
import LeadsTable from '../components/LeadsTable';

export default function DashboardPage({
  activeTab,
  leads,
  analytics,
  selectedCategory,
  onSelectCategory,
  onSelectLead
}) {
  if (activeTab === 'leads') {
    return (
      <div className="space-y-6">
        <LeadsTable
          leads={leads}
          selectedCategory={selectedCategory}
          onSelectCategory={onSelectCategory}
          onSelectLead={onSelectLead}
          pageSizeDefault={25}
        />
      </div>
    );
  }

  if (activeTab === 'analytics') {
    return (
      <div className="space-y-6">
        <SummaryCards
          summary={analytics.summary}
          activeCategory={selectedCategory}
          onFilterCategory={onSelectCategory}
        />
        <LeadCharts analytics={analytics} totalLeads={leads.length} />
        {!analytics.hasConversionStageData && (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-5 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Conversion Funnel:</span>{' '}
            Hidden because your current Airtable schema does not include conversion-stage fields (e.g.{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
              Stage
            </code>{' '}
            or{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
              Conversion Stage
            </code>
            ). Add a stage column in Airtable to enable real conversion funnel tracking.
          </div>
        )}
      </div>
    );
  }

  // Default: Overview
  return (
    <div className="space-y-6">
      <SummaryCards
        summary={analytics.summary}
        activeCategory={selectedCategory}
        onFilterCategory={onSelectCategory}
      />
      <LeadCharts analytics={analytics} totalLeads={leads.length} />
      <LeadsTable
        leads={leads}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        onSelectLead={onSelectLead}
        pageSizeDefault={10}
      />
    </div>
  );
}
