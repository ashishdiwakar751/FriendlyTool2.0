import { Router } from 'express';
import { getHealthStatus, getReadinessStatus, getLivenessStatus } from '../controllers/health.controller.js';

const router = Router();

router.get('/', getHealthStatus);
router.get('/health', getHealthStatus);
router.get('/ready', getReadinessStatus);
router.get('/live', getLivenessStatus);

export { router as healthRouter };
export default router;
