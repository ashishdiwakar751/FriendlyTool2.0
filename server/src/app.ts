import express, { Application } from 'express';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { APP_CONFIG } from './config/app.config.js';
import { securityHeadersMiddleware, corsMiddleware } from './middlewares/security.middleware.js';
import { globalRateLimiter } from './middlewares/rateLimiter.middleware.js';
import { requestLoggerMiddleware } from './middlewares/requestLogger.middleware.js';
import { notFoundHandler } from './middlewares/notFound.middleware.js';
import { globalErrorHandler } from './middlewares/error.middleware.js';
import healthRouter from './routes/health.route.js';
import swaggerRouter from './routes/swagger.route.js';
import { v1Router } from './routes/v1/index.js';

export const createApp = (): Application => {
  const app: Application = express();

  // Trust reverse proxy headers (Required for Render, Heroku, Cloudflare, AWS ELB)
  app.set('trust proxy', 1);

  // Core Security & Utilities
  app.use(securityHeadersMiddleware());
  app.use(corsMiddleware());
  app.use(globalRateLimiter);
  app.use(requestLoggerMiddleware);

  // Body & Cookie Parsing
  app.use(
    express.json({
      limit: '100mb',
      verify: (req, _res, buf) => {
        (req as unknown as { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '100mb' }));
  app.use(cookieParser());
  app.use(compression());

  // Direct System & Health Endpoints
  app.use('/health', healthRouter);
  app.use('/ready', healthRouter);
  app.use('/live', healthRouter);

  // OpenAPI Swagger Documentation (/api/docs)
  app.use('/api/docs', swaggerRouter);

  // Versioned API Routes (/api/v1)
  app.use(APP_CONFIG.API_PREFIX, v1Router);

  // 404 Route Handler
  app.use(notFoundHandler);

  // Global Error Handler
  app.use(globalErrorHandler);

  return app;
};
