import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import {
  fetchAllLeads,
  fetchLeadById,
  mapAirtableRecord,
  normalizeCategory,
  parseLeadScore
} from '../services/airtableService.js';
import {
  attachLeadStatus,
  getAllLeadStatuses,
  setLeadContacted
} from '../services/leadStatusService.js';
import { createApp } from '../app.js';

test('mapAirtableRecord maps exact Airtable fields including Recomanded Action and email', () => {
  const mapped = mapAirtableRecord({
    id: 'rec123ABC',
    createdTime: '2026-12-20T10:15:00.000Z',
    fields: {
      Name: 'Ava Patel',
      email: 'ava@acme.io',
      Phone: '+1 555-0142',
      Message: 'Need enterprise AI automation pricing for 25 seats.',
      'Lead Score': 92,
      Category: 'hot',
      Reason: 'High budget signal and urgent timeline.',
      'Recomanded Action': 'Schedule executive demo within 2 hours.'
    }
  });

  assert.equal(mapped.id, 'rec123ABC');
  assert.equal(mapped.name, 'Ava Patel');
  assert.equal(mapped.email, 'ava@acme.io');
  assert.equal(mapped.phone, '+1 555-0142');
  assert.equal(mapped.leadScore, 92);
  assert.equal(mapped.category, 'HOT');
  assert.equal(mapped.reason, 'High budget signal and urgent timeline.');
  assert.equal(mapped.recommendedAction, 'Schedule executive demo within 2 hours.');
  assert.equal(mapped.stage, null);
  assert.equal(mapped.createdTime, '2026-12-20T10:15:00.000Z');
});

test('normalizeCategory and parseLeadScore handle edge cases cleanly', () => {
  assert.equal(normalizeCategory(' warm '), 'WARM');
  assert.equal(normalizeCategory(null), 'UNKNOWN');
  assert.equal(parseLeadScore('84.6'), 85);
  assert.equal(parseLeadScore(150), 100);
  assert.equal(parseLeadScore(-5), 0);
  assert.equal(parseLeadScore(''), null);
});

test('fetchAllLeads handles Airtable pagination offsets and sorts newest first', async () => {
  const calls = [];
  const mockClient = {
    async get(url, { params }) {
      calls.push({ url, params });
      if (!params.offset) {
        return {
          data: {
            records: [
              {
                id: 'recOld',
                createdTime: '2026-12-10T08:00:00.000Z',
                fields: { Name: 'Older Lead', Category: 'COLD', 'Lead Score': 25 }
              }
            ],
            offset: 'page2_token'
          }
        };
      }
      return {
        data: {
          records: [
            {
              id: 'recNew',
              createdTime: '2026-12-25T09:00:00.000Z',
              fields: { Name: 'Newer Lead', Category: 'HOT', 'Lead Score': 91 }
            }
          ]
        }
      };
    }
  };

  const leads = await fetchAllLeads(mockClient);
  assert.equal(calls.length, 2);
  assert.equal(leads.length, 2);
  assert.equal(leads[0].id, 'recNew');
  assert.equal(leads[1].id, 'recOld');
});

test('fetchLeadById fetches single Airtable record', async () => {
  const mockClient = {
    async get(url) {
      assert.equal(url, '/recXYZ');
      return {
        data: {
          id: 'recXYZ',
          createdTime: '2026-12-22T12:00:00.000Z',
          fields: {
            Name: 'Liam Chen',
            email: 'liam@example.com',
            'Lead Score': 68,
            Category: 'WARM'
          }
        }
      };
    }
  };

  const lead = await fetchLeadById('recXYZ', mockClient);
  assert.equal(lead.name, 'Liam Chen');
  assert.equal(lead.category, 'WARM');
});

test('leadStatusService persists contacted status to disk across reads', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'lead-status-test-'));
  const storePath = path.join(tmpDir, 'statuses.json');

  const updated = await setLeadContacted('rec123', true, storePath);
  assert.equal(updated.contacted, true);
  assert.ok(updated.contactedAt);

  const map = await getAllLeadStatuses(storePath);
  const merged = attachLeadStatus({ id: 'rec123', name: 'Test' }, map);
  assert.equal(merged.contacted, true);
  assert.equal(merged.contactedAt, updated.contactedAt);

  await fs.rm(tmpDir, { recursive: true, force: true });
});

test('Express app health and n8n webhook endpoints respond properly', async () => {
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'ok');

    const webhookRes = await fetch(`${baseUrl}/api/webhooks/n8n`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        Name: 'Webhook Lead',
        email: 'hook@example.com',
        Category: 'HOT',
        'Lead Score': 88
      })
    });
    assert.equal(webhookRes.status, 202);
    const webhookJson = await webhookRes.json();
    assert.equal(webhookJson.accepted, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('CORS allows configured FRONTEND_ORIGIN and blocks unauthorized origins', async () => {
  const prevOrigin = process.env.FRONTEND_ORIGIN;
  process.env.FRONTEND_ORIGIN = 'https://ai-leads.vercel.app,http://localhost:5173';

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const allowedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://ai-leads.vercel.app' }
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(
      allowedRes.headers.get('access-control-allow-origin'),
      'https://ai-leads.vercel.app'
    );

    const blockedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil.example.com' }
    });
    assert.equal(blockedRes.status, 403);
  } finally {
    if (prevOrigin === undefined) {
      delete process.env.FRONTEND_ORIGIN;
    } else {
      process.env.FRONTEND_ORIGIN = prevOrigin;
    }
    await new Promise((resolve) => server.close(resolve));
  }
});
