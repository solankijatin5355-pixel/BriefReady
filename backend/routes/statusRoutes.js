import { Router } from 'express';
import { getStatusHandler } from '../controllers/statusController.js';

const router = Router();

router.get('/', getStatusHandler);

export default router;
