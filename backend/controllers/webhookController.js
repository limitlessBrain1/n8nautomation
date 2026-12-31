import axios from 'axios';
import { getConfig, isAirtableConfigured } from '../config/env.js';
import { normalizeCategory, parseLeadScore } from '../services/airtableService.js';
import {
  addSseClient,
  getConnectedClientCount,
  getRecentEvents,
  publishEvent
} from '../services/eventBusService.js';

/**
 * Optional inbound webhook endpoint for n8n workflows.
 * Accepts single lead objects or arrays and notifies connected dashboards via SSE.
 */
export function receiveN8nWebhook(req, res) {
  const config = getConfig();

  if (config.n8n.webhookSecret) {
    const providedSecret = req.headers['x-n8n-webhook-secret'];
    if (providedSecret !== config.n8n.webhookSecret) {
      return res.status(401).json({
        error: 'UNAUTHORIZED_WEBHOOK',
        message: 'Invalid x-n8n-webhook-secret header.'
      });
    }
  }

  const rawBody = req.body;
  const items = Array.isArray(rawBody) ? rawBody : [rawBody];
  const validItems = items.filter((item) => item && typeof item === 'object');

  if (validItems.length === 0) {
    return res.status(400).json({
      error: 'INVALID_PAYLOAD',
      message: 'Expected a JSON object or array of lead notification payloads.'
    });
  }

  const normalizedNotifications = validItems.map((item) => ({
    name: String(item.Name ?? item.name ?? 'New Lead').trim(),
    email: String(item.email ?? item.Email ?? '').trim(),
    category: normalizeCategory(item.Category ?? item.category ?? 'UNKNOWN'),
    leadScore: parseLeadScore(item['Lead Score'] ?? item.leadScore)
  }));

  const event = publishEvent('lead_received', {
    count: normalizedNotifications.length,
    leads: normalizedNotifications
  });

  return res.status(202).json({
    accepted: true,
    eventId: event.id,
    notifiedClients: getConnectedClientCount()
  });
}

/**
 * Server-Sent Events stream for real-time lead notifications from n8n.
 */
export function streamEvents(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ connectedAt: new Date().toISOString() })}\n\n`);

  const removeClient = addSseClient(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      clearInterval(heartbeat);
      removeClient();
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    removeClient();
  });
}

/**
 * Non-sensitive integration status for the CRM Settings/Integrations panel.
 */
export function getIntegrationStatus(req, res) {
  const config = getConfig();
  res.json({
    airtableConfigured: isAirtableConfigured(config),
    airtableTableName: config.airtable.tableName,
    n8nWebhookConfigured: Boolean(config.n8n.webhookUrl),
    n8nSecretEnabled: Boolean(config.n8n.webhookSecret),
    connectedDashboardClients: getConnectedClientCount(),
    recentEvents: getRecentEvents()
  });
}

/**
 * Optionally forwards a lead payload to the configured N8N_WEBHOOK_URL from the backend.
 * Never exposes N8N_WEBHOOK_URL to the frontend.
 */
export async function forwardToN8nWebhook(req, res) {
  const config = getConfig();

  if (!config.n8n.webhookUrl) {
    return res.status(400).json({
      error: 'N8N_NOT_CONFIGURED',
      message: 'N8N_WEBHOOK_URL is not configured in backend/.env.'
    });
  }

  try {
    const response = await axios.post(config.n8n.webhookUrl, req.body || {}, {
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    return res.json({
      forwarded: true,
      status: response.status
    });
  } catch (error) {
    return res.status(502).json({
      error: 'N8N_FORWARD_FAILED',
      message: error.response?.data?.message || error.message || 'Failed to reach N8N_WEBHOOK_URL.'
    });
  }
}
