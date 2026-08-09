import { Router } from 'express';
import healthRouter from './health.route.js';
import swaggerRouter from './swagger.route.js';
import { v1Router } from './v1/index.js';

const rootRouter = Router();

// Base System & Docs Routes
rootRouter.use('/health', healthRouter);
rootRouter.use('/docs', swaggerRouter);

// Versioned API Routes (/api/v1)
rootRouter.use('/v1', v1Router);

// Alias root endpoints directly to V1 for backward compatibility
rootRouter.use('/', v1Router);

export default rootRouter;
