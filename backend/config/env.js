import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PLACEHOLDER_PATTERNS = [
  'pat_your_personal_access_token_here',
  'app_your_base_id_here',
  'your_token_here',
  'your_base_id_here'
];

function cleanEnv(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  return value.trim();
}

function isRealValue(value) {
  const trimmed = cleanEnv(value);
  return Boolean(trimmed) && !PLACEHOLDER_PATTERNS.includes(trimmed);
}

export function getConfig() {
  return {
    port: Number(process.env.PORT) || 5000,
    frontendOrigin: cleanEnv(process.env.FRONTEND_ORIGIN, 'http://localhost:5173'),
    airtable: {
      pat: cleanEnv(process.env.AIRTABLE_PAT),
      baseId: cleanEnv(process.env.AIRTABLE_BASE_ID),
      tableName: cleanEnv(process.env.AIRTABLE_TABLE_NAME, 'Table 1')
    },
    n8n: {
      webhookUrl: cleanEnv(process.env.N8N_WEBHOOK_URL),
      webhookSecret: cleanEnv(process.env.N8N_WEBHOOK_SECRET)
    }
  };
}

export function isAirtableConfigured(config = getConfig()) {
  return isRealValue(config.airtable.pat) && isRealValue(config.airtable.baseId) && Boolean(config.airtable.tableName);
}
