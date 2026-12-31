import axios from 'axios';
import { getConfig, isAirtableConfigured } from '../config/env.js';

export class AirtableServiceError extends Error {
  constructor(message, statusCode = 500, code = 'AIRTABLE_ERROR', details = null) {
    super(message);
    this.name = 'AirtableServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Normalizes an Airtable category string into HOT, WARM, COLD, or UNKNOWN.
 */
export function normalizeCategory(rawCategory) {
  if (typeof rawCategory !== 'string') return 'UNKNOWN';
  const upper = rawCategory.trim().toUpperCase();
  if (upper === 'HOT' || upper === 'WARM' || upper === 'COLD') {
    return upper;
  }
  return upper || 'UNKNOWN';
}

/**
 * Parses a lead score to a bounded number (0-100) or null if missing/non-numeric.
 */
export function parseLeadScore(rawScore) {
  if (rawScore === null || rawScore === undefined || rawScore === '') return null;
  const parsed = Number(rawScore);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.min(100, Math.round(parsed)));
}

/**
 * Maps a raw Airtable record to the normalized dashboard lead format.
 * Handles exact Airtable column names including "Recomanded Action" and lowercase "email".
 */
export function mapAirtableRecord(record) {
  const fields = record?.fields || {};

  const rawRecommended =
    fields['Recomanded Action'] ??
    fields['Recommended Action'] ??
    fields['recommendedAction'] ??
    '';

  const rawStage =
    fields['Conversion Stage'] ??
    fields['Stage'] ??
    fields['Deal Stage'] ??
    null;

  return {
    id: record.id,
    name: String(fields['Name'] ?? fields['name'] ?? '').trim(),
    email: String(fields['email'] ?? fields['Email'] ?? '').trim(),
    phone: String(fields['Phone'] ?? fields['phone'] ?? '').trim(),
    message: String(fields['Message'] ?? fields['message'] ?? '').trim(),
    leadScore: parseLeadScore(fields['Lead Score'] ?? fields['leadScore']),
    category: normalizeCategory(fields['Category'] ?? fields['category']),
    reason: String(fields['Reason'] ?? fields['reason'] ?? '').trim(),
    recommendedAction: String(rawRecommended).trim(),
    stage: typeof rawStage === 'string' && rawStage.trim() ? rawStage.trim() : null,
    createdTime: record.createdTime || fields['Created'] || null
  };
}

function createAirtableClient(config) {
  const encodedTable = encodeURIComponent(config.airtable.tableName);
  return axios.create({
    baseURL: `https://api.airtable.com/v0/${config.airtable.baseId}/${encodedTable}`,
    timeout: 15000,
    headers: {
      Authorization: `Bearer ${config.airtable.pat}`,
      'Content-Type': 'application/json'
    }
  });
}

function translateAxiosError(error) {
  if (error instanceof AirtableServiceError) return error;

  if (error.response) {
    const status = error.response.status;
    const airtableErr = error.response.data?.error;
    const message =
      (typeof airtableErr === 'object' ? airtableErr?.message : airtableErr) ||
      error.message ||
      'Airtable API request failed';

    if (status === 401 || status === 403) {
      return new AirtableServiceError(
        'Airtable authentication failed. Verify AIRTABLE_PAT permissions and base access.',
        status,
        'AIRTABLE_AUTH_ERROR',
        message
      );
    }
    if (status === 404) {
      return new AirtableServiceError(
        'Airtable record, base, or table not found. Verify AIRTABLE_BASE_ID and AIRTABLE_TABLE_NAME.',
        404,
        'AIRTABLE_NOT_FOUND',
        message
      );
    }
    if (status === 429) {
      return new AirtableServiceError(
        'Airtable API rate limit reached. Please retry shortly.',
        429,
        'AIRTABLE_RATE_LIMIT',
        message
      );
    }
    return new AirtableServiceError(message, status, 'AIRTABLE_API_ERROR', airtableErr || null);
  }

  if (error.code === 'ECONNABORTED') {
    return new AirtableServiceError('Airtable request timed out.', 504, 'AIRTABLE_TIMEOUT');
  }

  return new AirtableServiceError(
    'Unable to reach Airtable API. Check network connectivity.',
    502,
    'AIRTABLE_NETWORK_ERROR',
    error.message
  );
}

/**
 * Retrieves all lead records from Airtable, automatically following pagination offsets.
 */
export async function fetchAllLeads(customClient = null) {
  const config = getConfig();
  if (!customClient && !isAirtableConfigured(config)) {
    throw new AirtableServiceError(
      'Airtable credentials are not configured. Set AIRTABLE_PAT, AIRTABLE_BASE_ID, and AIRTABLE_TABLE_NAME in backend/.env.',
      503,
      'AIRTABLE_NOT_CONFIGURED'
    );
  }

  const client = customClient || createAirtableClient(config);
  const allRecords = [];
  let offset = undefined;

  try {
    do {
      const params = {
        pageSize: 100
      };
      if (offset) {
        params.offset = offset;
      }

      const response = await client.get('', { params });
      const records = Array.isArray(response.data?.records) ? response.data.records : [];
      allRecords.push(...records.map(mapAirtableRecord));
      offset = response.data?.offset;
    } while (offset);

    // Sort newest first by createdTime when available
    allRecords.sort((a, b) => {
      const timeA = a.createdTime ? new Date(a.createdTime).getTime() : 0;
      const timeB = b.createdTime ? new Date(b.createdTime).getTime() : 0;
      return timeB - timeA;
    });

    return allRecords;
  } catch (error) {
    throw translateAxiosError(error);
  }
}

/**
 * Retrieves a single lead record from Airtable by record ID.
 */
export async function fetchLeadById(id, customClient = null) {
  const config = getConfig();
  if (!customClient && !isAirtableConfigured(config)) {
    throw new AirtableServiceError(
      'Airtable credentials are not configured. Set AIRTABLE_PAT, AIRTABLE_BASE_ID, and AIRTABLE_TABLE_NAME in backend/.env.',
      503,
      'AIRTABLE_NOT_CONFIGURED'
    );
  }

  if (!id || typeof id !== 'string') {
    throw new AirtableServiceError('Lead ID is required.', 400, 'INVALID_LEAD_ID');
  }

  const client = customClient || createAirtableClient(config);

  try {
    const response = await client.get(`/${encodeURIComponent(id)}`);
    return mapAirtableRecord(response.data);
  } catch (error) {
    throw translateAxiosError(error);
  }
}
