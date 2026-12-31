import { fetchAllLeads, fetchLeadById } from '../services/airtableService.js';
import {
  attachLeadStatus,
  getAllLeadStatuses,
  getLeadStatus,
  setLeadContacted
} from '../services/leadStatusService.js';
import { publishEvent } from '../services/eventBusService.js';

export async function getLeads(req, res, next) {
  try {
    const [leads, statusMap] = await Promise.all([fetchAllLeads(), getAllLeadStatuses()]);
    const enrichedLeads = leads.map((lead) => attachLeadStatus(lead, statusMap));

    res.json({
      leads: enrichedLeads,
      total: enrichedLeads.length,
      syncedAt: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
}

export async function getLeadById(req, res, next) {
  try {
    const { id } = req.params;
    const [lead, status] = await Promise.all([fetchLeadById(id), getLeadStatus(id)]);

    res.json({
      lead: {
        ...lead,
        contacted: Boolean(status.contacted),
        contactedAt: status.contactedAt || null
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function updateLeadContactStatus(req, res, next) {
  try {
    const { id } = req.params;
    const contacted = req.body?.contacted !== undefined ? Boolean(req.body.contacted) : true;

    // Verify the lead actually exists in Airtable before persisting contacted status
    await fetchLeadById(id);

    const updated = await setLeadContacted(id, contacted);
    publishEvent('lead_updated', { id, ...updated });

    res.json({
      id,
      contacted: updated.contacted,
      contactedAt: updated.contactedAt
    });
  } catch (error) {
    next(error);
  }
}
