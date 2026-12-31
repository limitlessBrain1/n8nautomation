import { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import LeadDetailModal from './components/LeadDetailModal';
import { DashboardSkeleton, ErrorState } from './components/StateFeedback';
import DashboardPage from './pages/DashboardPage';
import IntegrationsPage from './pages/IntegrationsPage';
import { useLeads } from './hooks/useLeads';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedLead, setSelectedLead] = useState(null);

  const {
    leads,
    analytics,
    syncedAt,
    loading,
    refreshing,
    error,
    integrationStatus,
    liveNotification,
    dismissNotification,
    refresh,
    reload,
    getSingleLead,
    toggleLeadContacted
  } = useLeads();

  const handleFilterCategory = (category) => {
    setSelectedCategory((prev) =>
      prev === category && category !== 'ALL' ? 'ALL' : category
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        hotCount={analytics.summary.hot.value}
        airtableConfigured={Boolean(integrationStatus?.airtableConfigured) && !error}
      />

      <div className="lg:pl-64">
        <Header
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          syncedAt={syncedAt}
          refreshing={refreshing}
          onRefresh={refresh}
          liveNotification={liveNotification}
          onDismissNotification={dismissNotification}
        />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {activeTab === 'integrations' ? (
            <IntegrationsPage integrationStatus={integrationStatus} />
          ) : loading ? (
            <DashboardSkeleton />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : (
            <DashboardPage
              activeTab={activeTab}
              leads={leads}
              analytics={analytics}
              selectedCategory={selectedCategory}
              onSelectCategory={handleFilterCategory}
              onSelectLead={setSelectedLead}
            />
          )}
        </main>
      </div>

      {selectedLead && (
        <LeadDetailModal
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          getSingleLead={getSingleLead}
          onToggleContacted={toggleLeadContacted}
        />
      )}
    </div>
  );
}
