import winston from 'winston';
import { loggerConfig } from '../../config/logger.config.js';

export const logger = winston.createLogger(loggerConfig);
