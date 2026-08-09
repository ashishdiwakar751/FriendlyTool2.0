import rateLimit, { RateLimitRequestHandler } from 'express-rate-limit';
import { env } from '../config/env.config.js';
import { HTTP_STATUS } from '../constants/httpStatusCodes.js';
import { RESPONSE_MESSAGES } from '../constants/messages.js';

export const globalRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
    message: RESPONSE_MESSAGES.TOO_MANY_REQUESTS,
    timestamp: new Date().toISOString(),
  },
});
