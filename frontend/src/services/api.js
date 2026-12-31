import axios from 'axios';

export function resolveApiBaseUrl(rawUrl = import.meta.env.VITE_API_BASE_URL) {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return '/api';

  const withoutTrailingSlash = trimmed.replace(/\/+$/, '');
  if (withoutTrailingSlash.startsWith('http') && !withoutTrailingSlash.endsWith('/api')) {
    return `${withoutTrailingSlash}/api`;
  }
  return withoutTrailingSlash;
}

const API_BASE_URL = resolveApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

export async function fetchLeads() {
  const response = await apiClient.get('/leads');
  return response.data;
}

export async function fetchLeadById(id) {
  const response = await apiClient.get(`/leads/${encodeURIComponent(id)}`);
  return response.data;
}

export async function updateLeadContactStatus(id, contacted) {
  const response = await apiClient.patch(`/leads/${encodeURIComponent(id)}/contact`, {
    contacted
  });
  return response.data;
}

export async function fetchIntegrationStatus() {
  const response = await apiClient.get('/integrations/status');
  return response.data;
}

export async function forwardTestToN8n(payload) {
  const response = await apiClient.post('/integrations/n8n/forward', payload);
  return response.data;
}

export function getEventsUrl() {
  if (API_BASE_URL.startsWith('http')) {
    return `${API_BASE_URL}/events`;
  }
  return '/api/events';
}

export function getWebhookDisplayUrl() {
  if (API_BASE_URL.startsWith('http')) {
    return `${API_BASE_URL}/webhooks/n8n`;
  }
  return 'http://localhost:5000/api/webhooks/n8n';
}
