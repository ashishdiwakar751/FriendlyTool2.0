import morgan, { StreamOptions } from 'morgan';
import { RequestHandler } from 'express';
import { logger } from '../core/logger/logger.js';
import { env } from '../config/env.config.js';

const stream: StreamOptions = {
  write: (message: string) => logger.info(message.trim()),
};

const format = env.NODE_ENV === 'production' ? 'combined' : 'dev';

export const requestLoggerMiddleware: RequestHandler = morgan(format, { stream });
