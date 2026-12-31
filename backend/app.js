import express from 'express';
import cors from 'cors';
import { getConfig, isAirtableConfigured } from './config/env.js';
import leadsRoutes from './routes/leadsRoutes.js';
import integrationRoutes from './routes/integrationRoutes.js';
import { AirtableServiceError } from './services/airtableService.js';

export function createApp() {
  const app = express();
  const config = getConfig();

  const allowedOrigins = config.frontendOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const isOriginAllowed = (origin) => {
    if (!origin) return true;
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
      return true;
    }
    return allowedOrigins.some((pattern) => {
      if (!pattern.includes('*')) return false;
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      return new RegExp(`^${escaped}$`).test(normalized);
    });
  };

  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        const corsError = new Error(`CORS policy: Origin ${origin} is not allowed.`);
        corsError.statusCode = 403;
        return callback(corsError);
      },
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-n8n-webhook-secret']
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    const currentConfig = getConfig();
    res.json({
      status: 'ok',
      service: 'AI Lead Management System API',
      airtableConfigured: isAirtableConfigured(currentConfig),
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/leads', leadsRoutes);
  app.use('/api', integrationRoutes);

  app.use((req, res) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`
    });
  });

  app.use((err, req, res, _next) => {
    if (err instanceof AirtableServiceError) {
      return res.status(err.statusCode).json({
        error: err.code,
        message: err.message,
        details: err.details
      });
    }

    console.error('[Backend Error]', err);
    return res.status(err.statusCode || 500).json({
      error: 'INTERNAL_SERVER_ERROR',
      message: err.message || 'An unexpected server error occurred.'
    });
  });

  return app;
}
