import { Router } from 'express';
import { analyzeRequest } from '../controllers/analyzeController.js';
import { analyzeLimiter } from '../middleware/rateLimiter.js';
import { validateBody, analyzeRequestSchema } from '../middleware/validate.js';

const router = Router();

router.post('/', analyzeLimiter, validateBody(analyzeRequestSchema), analyzeRequest);

export default router;
