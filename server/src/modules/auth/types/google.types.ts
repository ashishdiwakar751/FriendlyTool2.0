export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export type GoogleAccessType = 'offline' | 'online';
export type GooglePromptType = 'consent' | 'select_account' | 'none';

export interface GoogleAuthUrlOptions {
  state?: string;
  scope?: string | string[];
  accessType?: GoogleAccessType;
  prompt?: GooglePromptType;
  includeGrantedScopes?: boolean;
  codeChallenge?: string;
  codeChallengeMethod?: 'S256';
  loginHint?: string;
}

export interface GoogleTokenRequestOptions {
  code: string;
  redirectUri?: string;
  codeVerifier?: string;
}

export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  token_type: string;
  id_token?: string;
}

export interface GoogleUserProfile {
  sub: string;
  name: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  email: string;
  email_verified: boolean;
  locale?: string;
}

export interface PKCEPair {
  codeVerifier: string;
  codeChallenge: string;
}

export interface GoogleOAuthStatePayload {
  state: string;
  createdAt: number;
  redirectUrl?: string;
}
