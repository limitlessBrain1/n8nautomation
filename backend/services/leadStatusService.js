import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_STORE_PATH = path.resolve(__dirname, '../data/lead-statuses.json');

let writeQueue = Promise.resolve();

async function readStore(storePath = DEFAULT_STORE_PATH) {
  try {
    const raw = await fs.readFile(storePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    if (error.code === 'ENOENT') {
      return {};
    }
    throw error;
  }
}

async function writeStore(data, storePath = DEFAULT_STORE_PATH) {
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  const tempPath = `${storePath}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tempPath, storePath);
}

export async function getAllLeadStatuses(storePath = DEFAULT_STORE_PATH) {
  return readStore(storePath);
}

export async function getLeadStatus(leadId, storePath = DEFAULT_STORE_PATH) {
  const store = await readStore(storePath);
  return store[leadId] || { contacted: false, contactedAt: null };
}

export async function setLeadContacted(leadId, contacted = true, storePath = DEFAULT_STORE_PATH) {
  const task = writeQueue.then(async () => {
    const store = await readStore(storePath);
    const updatedEntry = {
      contacted: Boolean(contacted),
      contactedAt: contacted ? new Date().toISOString() : null
    };
    store[leadId] = updatedEntry;
    await writeStore(store, storePath);
    return updatedEntry;
  });

  writeQueue = task.catch(() => {});
  return task;
}

export function attachLeadStatus(lead, statusMap) {
  const status = statusMap?.[lead.id] || { contacted: false, contactedAt: null };
  return {
    ...lead,
    contacted: Boolean(status.contacted),
    contactedAt: status.contactedAt || null
  };
}
