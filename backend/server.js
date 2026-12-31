import { createApp } from './app.js';
import { getConfig, isAirtableConfigured } from './config/env.js';

const config = getConfig();
const app = createApp();

app.listen(config.port, () => {
  console.log(`AI Lead Management Backend running on http://localhost:${config.port}`);
  if (!isAirtableConfigured(config)) {
    console.warn(
      'Warning: AIRTABLE_PAT or AIRTABLE_BASE_ID is not configured yet. Copy backend/.env.example to backend/.env to connect Airtable.'
    );
  }
});
