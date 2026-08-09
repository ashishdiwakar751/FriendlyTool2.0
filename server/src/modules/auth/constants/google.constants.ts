export const GOOGLE_OAUTH_ENDPOINTS = {
  AUTH_URI: 'https://accounts.google.com/o/oauth2/v2/auth',
  TOKEN_URI: 'https://oauth2.googleapis.com/token',
  USER_INFO_URI: 'https://www.googleapis.com/oauth2/v3/userinfo',
  REVOKE_URI: 'https://oauth2.googleapis.com/revoke',
} as const;

export const GOOGLE_OAUTH_SCOPES = {
  OPENID: 'openid',
  EMAIL: 'email',
  PROFILE: 'profile',
} as const;

export const DEFAULT_GOOGLE_SCOPES: readonly string[] = [
  GOOGLE_OAUTH_SCOPES.OPENID,
  GOOGLE_OAUTH_SCOPES.EMAIL,
  GOOGLE_OAUTH_SCOPES.PROFILE,
];

export const GOOGLE_OAUTH_PARAMS = {
  RESPONSE_TYPE: 'code',
  GRANT_TYPE: 'authorization_code',
  REFRESH_GRANT_TYPE: 'refresh_token',
  ACCESS_TYPE: {
    OFFLINE: 'offline',
    ONLINE: 'online',
  },
  PROMPT: {
    CONSENT: 'consent',
    SELECT_ACCOUNT: 'select_account',
    NONE: 'none',
  },
  PKCE_CODE_CHALLENGE_METHOD: 'S256',
  STATE_BYTE_LENGTH: 32,
  PKCE_VERIFIER_BYTE_LENGTH: 32,
} as const;

export const GOOGLE_OAUTH_CONSTANTS = {
  ENDPOINTS: GOOGLE_OAUTH_ENDPOINTS,
  SCOPES: GOOGLE_OAUTH_SCOPES,
  DEFAULT_SCOPES: DEFAULT_GOOGLE_SCOPES,
  PARAMS: GOOGLE_OAUTH_PARAMS,
} as const;
