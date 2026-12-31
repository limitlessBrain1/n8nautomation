import { Router } from 'express';
import {
  forwardToN8nWebhook,
  getIntegrationStatus,
  receiveN8nWebhook,
  streamEvents
} from '../controllers/webhookController.js';

const router = Router();

router.get('/events', streamEvents);
router.get('/integrations/status', getIntegrationStatus);
router.post('/webhooks/n8n', receiveN8nWebhook);
router.post('/integrations/n8n/forward', forwardToN8nWebhook);

export default router;
