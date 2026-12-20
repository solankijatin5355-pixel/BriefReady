import { Router } from 'express';
import {
  createProjectHandler,
  listProjectsHandler,
  getProjectHandler,
  updateProjectHandler,
  deleteProjectHandler,
  getStatsHandler,
} from '../controllers/projectController.js';
import { validateBody, validateProjectId } from '../middleware/validate.js';
import { createProjectSchema, updateProjectSchema } from '../services/schemaValidator.js';

const router = Router();

router.get('/stats', getStatsHandler);
router.post('/', validateBody(createProjectSchema), createProjectHandler);
router.get('/', listProjectsHandler);
router.get('/:id', validateProjectId, getProjectHandler);
router.put('/:id', validateProjectId, validateBody(updateProjectSchema), updateProjectHandler);
router.delete('/:id', validateProjectId, deleteProjectHandler);

export default router;
