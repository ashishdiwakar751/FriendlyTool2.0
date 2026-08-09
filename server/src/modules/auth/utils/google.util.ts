import crypto from 'crypto';
import { GOOGLE_OAUTH_CONSTANTS } from '../constants/google.constants.js';
import {
  GoogleAuthUrlOptions,
  GoogleOAuthConfig,
  GoogleTokenRequestOptions,
  GoogleTokenResponse,
  GoogleUserProfile,
  PKCEPair,
} from '../types/google.types.js';
import { googleEnvSchema, googleUserProfileSchema } from '../validators/google.schema.js';

/**
 * Validates Google OAuth environment variables.
 * @returns Validated GoogleOAuthConfig object.
 */
export const validateGoogleEnv = (): GoogleOAuthConfig => {
  const result = googleEnvSchema.safeParse(process.env);
  if (!result.success) {
    const errorDetails = JSON.stringify(result.error.format(), null, 2);
    throw new Error(`Google OAuth environment configuration error:\n${errorDetails}`);
  }

  return {
    clientId: result.data.GOOGLE_CLIENT_ID,
    clientSecret: result.data.GOOGLE_CLIENT_SECRET,
    redirectUri: result.data.GOOGLE_REDIRECT_URI,
  };
};

/**
 * Checks whether Google OAuth environment variables are configured.
 */
export const isGoogleAuthConfigured = (): boolean => {
  const result = googleEnvSchema.safeParse(process.env);
  return result.success;
};

/**
 * Generates a cryptographically secure random state parameter for OAuth request CSRF protection.
 * @param byteLength Number of random bytes (default: 32).
 */
export const generateOAuthState = (
  byteLength: number = GOOGLE_OAUTH_CONSTANTS.PARAMS.STATE_BYTE_LENGTH
): string => {
  return crypto.randomBytes(byteLength).toString('hex');
};

/**
 * Verifies received OAuth state against expected state in a timing-safe manner.
 */
export const verifyOAuthState = (receivedState: string, expectedState: string): boolean => {
  if (!receivedState || !expectedState) {
    return false;
  }

  const bufReceived = Buffer.from(receivedState, 'utf-8');
  const bufExpected = Buffer.from(expectedState, 'utf-8');

  if (bufReceived.length !== bufExpected.length) {
    return false;
  }

  return crypto.timingSafeEqual(bufReceived, bufExpected);
};

/**
 * Converts a Buffer to a URL-safe Base64 string according to RFC 7636.
 */
export const base64UrlEncode = (buffer: Buffer): string => {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
};

/**
 * Generates a PKCE code_verifier and code_challenge (S256).
 * @param byteLength Number of random bytes for the verifier (default: 32).
 */
export const generatePKCEPair = (
  byteLength: number = GOOGLE_OAUTH_CONSTANTS.PARAMS.PKCE_VERIFIER_BYTE_LENGTH
): PKCEPair => {
  const randomBuffer = crypto.randomBytes(byteLength);
  const codeVerifier = base64UrlEncode(randomBuffer);

  const hash = crypto.createHash('sha256').update(codeVerifier).digest();
  const codeChallenge = base64UrlEncode(hash);

  return {
    codeVerifier,
    codeChallenge,
  };
};

/**
 * Builds the Google OAuth 2.0 Authorization URL.
 * @param options Optional options such as state, custom scope, prompt, PKCE challenge.
 * @param config Optional explicit Google config; defaults to validated env.
 */
export const buildGoogleAuthUrl = (
  options: GoogleAuthUrlOptions = {},
  config?: GoogleOAuthConfig
): string => {
  const activeConfig = config || validateGoogleEnv();

  const scopes = Array.isArray(options.scope)
    ? options.scope.join(' ')
    : options.scope || GOOGLE_OAUTH_CONSTANTS.DEFAULT_SCOPES.join(' ');

  const url = new URL(GOOGLE_OAUTH_CONSTANTS.ENDPOINTS.AUTH_URI);

  url.searchParams.append('client_id', activeConfig.clientId);
  url.searchParams.append('redirect_uri', activeConfig.redirectUri);
  url.searchParams.append('response_type', GOOGLE_OAUTH_CONSTANTS.PARAMS.RESPONSE_TYPE);
  url.searchParams.append('scope', scopes);

  if (options.state) {
    url.searchParams.append('state', options.state);
  }

  if (options.accessType) {
    url.searchParams.append('access_type', options.accessType);
  }

  if (options.prompt) {
    url.searchParams.append('prompt', options.prompt);
  }

  if (options.includeGrantedScopes !== undefined) {
    url.searchParams.append('include_granted_scopes', String(options.includeGrantedScopes));
  }

  if (options.codeChallenge) {
    url.searchParams.append('code_challenge', options.codeChallenge);
    url.searchParams.append(
      'code_challenge_method',
      options.codeChallengeMethod || GOOGLE_OAUTH_CONSTANTS.PARAMS.PKCE_CODE_CHALLENGE_METHOD
    );
  }

  if (options.loginHint) {
    url.searchParams.append('login_hint', options.loginHint);
  }

  return url.toString();
};

/**
 * Utility function to exchange an authorization code for tokens with Google's OAuth server.
 * @param options Exchange options including the code and optional PKCE code verifier.
 * @param config Optional explicit Google config; defaults to validated env.
 */
export const exchangeCodeForTokens = async (
  options: GoogleTokenRequestOptions,
  config?: GoogleOAuthConfig
): Promise<GoogleTokenResponse> => {
  const activeConfig = config || validateGoogleEnv();
  const redirectUri = options.redirectUri || activeConfig.redirectUri;

  const bodyParams = new URLSearchParams({
    code: options.code,
    client_id: activeConfig.clientId,
    client_secret: activeConfig.clientSecret,
    redirect_uri: redirectUri,
    grant_type: GOOGLE_OAUTH_CONSTANTS.PARAMS.GRANT_TYPE,
  });

  if (options.codeVerifier) {
    bodyParams.append('code_verifier', options.codeVerifier);
  }

  const response = await fetch(GOOGLE_OAUTH_CONSTANTS.ENDPOINTS.TOKEN_URI, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: bodyParams,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Google token exchange failed (${response.status}): ${errorBody}`);
  }

  const data = (await response.json()) as GoogleTokenResponse;
  return data;
};

/**
 * Utility function to fetch the Google user profile using an access token.
 * @param accessToken Valid Google access token.
 */
export const fetchGoogleUserProfile = async (
  accessToken: string
): Promise<GoogleUserProfile> => {
  const response = await fetch(GOOGLE_OAUTH_CONSTANTS.ENDPOINTS.USER_INFO_URI, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Failed to fetch Google user profile (${response.status}): ${errorBody}`);
  }

  const rawProfile = await response.json();
  const parsedProfile = googleUserProfileSchema.safeParse(rawProfile);

  if (!parsedProfile.success) {
    throw new Error(
      `Invalid Google user profile response structure: ${JSON.stringify(
        parsedProfile.error.format()
      )}`
    );
  }

  return parsedProfile.data;
};
