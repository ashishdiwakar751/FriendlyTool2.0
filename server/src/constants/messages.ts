export const RESPONSE_MESSAGES = {
  HEALTH_CHECK_SUCCESS: 'Health status retrieved successfully',
  NOT_FOUND: 'Requested resource not found',
  INTERNAL_SERVER_ERROR: 'An unexpected internal server error occurred',
  TOO_MANY_REQUESTS: 'Too many requests from this IP, please try again later',
  VALIDATION_ERROR: 'Validation failed for request data',
  DB_CONNECTION_SUCCESS: 'Database connected successfully',
  DB_CONNECTION_FAILURE: 'Database connection failed',
} as const;
