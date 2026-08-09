export const APP_CONFIG = {
  NAME: 'FriendlyTool',
  API_PREFIX: '/api/v1',
  VERSION: '1.0.0',
  DEFAULT_LANGUAGE: 'en',
  DEFAULT_THEME: 'dark',
  UPLOAD_LIMITS: {
    MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024, // 10MB
    MAX_FILES_COUNT: 5,
    ALLOWED_IMAGE_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    ALLOWED_DOCUMENT_MIME_TYPES: ['application/pdf'],
  },
} as const;
