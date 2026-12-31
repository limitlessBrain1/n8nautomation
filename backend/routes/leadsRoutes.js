import { Router } from 'express';
import {
  getLeadById,
  getLeads,
  updateLeadContactStatus
} from '../controllers/leadsController.js';

const router = Router();

router.get('/', getLeads);
router.get('/:id', getLeadById);
router.patch('/:id/contact', updateLeadContactStatus);

export default router;
