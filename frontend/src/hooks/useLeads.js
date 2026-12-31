import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchIntegrationStatus,
  fetchLeadById,
  fetchLeads,
  getEventsUrl,
  updateLeadContactStatus
} from '../services/api';
import { buildLeadAnalytics } from '../services/analytics';

function extractErrorInfo(err) {
  const status = err?.response?.status || null;
  const code = err?.response?.data?.error || 'REQUEST_FAILED';
  const message =
    err?.response?.data?.message ||
    err?.message ||
    'Unable to load leads from the backend API.';
  return { status, code, message };
}

export function useLeads() {
  const [leads, setLeads] = useState([]);
  const [syncedAt, setSyncedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [integrationStatus, setIntegrationStatus] = useState(null);
  const [liveNotification, setLiveNotification] = useState(null);

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [leadsRes, statusRes] = await Promise.all([
        fetchLeads(),
        fetchIntegrationStatus().catch(() => null)
      ]);
      setLeads(Array.isArray(leadsRes?.leads) ? leadsRes.leads : []);
      setSyncedAt(leadsRes?.syncedAt || new Date().toISOString());
      if (statusRes) {
        setIntegrationStatus(statusRes);
      }
      setError(null);
    } catch (err) {
      setError(extractErrorInfo(err));
      const statusRes = await fetchIntegrationStatus().catch(() => null);
      if (statusRes) {
        setIntegrationStatus(statusRes);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Listen for optional n8n webhook notifications via Server-Sent Events
  useEffect(() => {
    let eventSource;
    try {
      eventSource = new EventSource(getEventsUrl());

      eventSource.addEventListener('lead_received', (event) => {
        try {
          const parsed = JSON.parse(event.data);
          setLiveNotification({
            id: parsed.id,
            leads: parsed.payload?.leads || [],
            receivedAt: parsed.receivedAt
          });
          loadData({ silent: true });
        } catch {
          // Ignore malformed event payload
        }
      });

      eventSource.addEventListener('lead_updated', (event) => {
        try {
          const parsed = JSON.parse(event.data);
          const { id, contacted, contactedAt } = parsed.payload || {};
          if (id) {
            setLeads((prev) =>
              prev.map((lead) =>
                lead.id === id ? { ...lead, contacted, contactedAt } : lead
              )
            );
          }
        } catch {
          // Ignore malformed event payload
        }
      });
    } catch {
      // SSE optional; ignore if unsupported
    }

    return () => {
      eventSource?.close();
    };
  }, [loadData]);

  const getSingleLead = useCallback(async (id) => {
    const res = await fetchLeadById(id);
    return res.lead;
  }, []);

  const toggleLeadContacted = useCallback(async (id, nextContacted) => {
    const updated = await updateLeadContactStatus(id, nextContacted);
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === id
          ? {
              ...lead,
              contacted: updated.contacted,
              contactedAt: updated.contactedAt
            }
          : lead
      )
    );
    return updated;
  }, []);

  const analytics = useMemo(() => buildLeadAnalytics(leads), [leads]);

  const dismissNotification = useCallback(() => {
    setLiveNotification(null);
  }, []);

  return {
    leads,
    analytics,
    syncedAt,
    loading,
    refreshing,
    error,
    integrationStatus,
    liveNotification,
    dismissNotification,
    refresh: () => loadData({ silent: true }),
    reload: () => loadData({ silent: false }),
    getSingleLead,
    toggleLeadContacted
  };
}
