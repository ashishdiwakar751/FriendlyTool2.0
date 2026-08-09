import {
  buildGoogleAuthUrl,
  generateOAuthState,
  generatePKCEPair,
  validateGoogleEnv,
} from '../utils/google.util.js';
import { GoogleAuthUrlOptions } from '../types/google.types.js';
import { logger } from '../../../utils/logger.js';

export interface GoogleLoginResult {
  url: string;
  state: string;
  codeVerifier: string;
}

export class GoogleLoginService {
  /**
   * Generates Google OAuth authorization URL, state parameter, and PKCE pair.
   * @param options Optional custom authorization URL options.
   * @returns Object containing the generated authorization URL, OAuth state, and PKCE code verifier.
   */
  public getGoogleLoginUrl(options?: GoogleAuthUrlOptions): GoogleLoginResult {
    logger.info('Initiating Google Login authorization URL generation');

    // 1. Validate environment configuration
    validateGoogleEnv();

    // 2. Generate secure state parameter
    const state = generateOAuthState();

    // 3. Generate PKCE verifier and challenge
    const pkce = generatePKCEPair();

    // 4. Build Google Authorization URL
    const url = buildGoogleAuthUrl({
      ...options,
      state,
      codeChallenge: pkce.codeChallenge,
      codeChallengeMethod: 'S256',
    });

    logger.info('Successfully generated Google OAuth authorization URL with PKCE and state');

    return {
      url,
      state,
      codeVerifier: pkce.codeVerifier,
    };
  }
}

export const googleLoginService = new GoogleLoginService();
