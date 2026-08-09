import { z } from 'zod';

export const googleEnvSchema = z.object({
  GOOGLE_CLIENT_ID: z
    .string({ required_error: 'GOOGLE_CLIENT_ID is required' })
    .min(1, 'GOOGLE_CLIENT_ID cannot be empty'),
  GOOGLE_CLIENT_SECRET: z
    .string({ required_error: 'GOOGLE_CLIENT_SECRET is required' })
    .min(1, 'GOOGLE_CLIENT_SECRET cannot be empty'),
  GOOGLE_REDIRECT_URI: z
    .string({ required_error: 'GOOGLE_REDIRECT_URI is required' })
    .url('GOOGLE_REDIRECT_URI must be a valid URL'),
});

export const googleAuthUrlOptionsSchema = z.object({
  state: z.string().optional(),
  scope: z.union([z.string(), z.array(z.string())]).optional(),
  accessType: z.enum(['offline', 'online']).optional(),
  prompt: z.enum(['consent', 'select_account', 'none']).optional(),
  includeGrantedScopes: z.boolean().optional(),
  codeChallenge: z.string().optional(),
  codeChallengeMethod: z.literal('S256').optional(),
  loginHint: z.string().optional(),
});

export const googleCallbackQuerySchema = z.object({
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
  error_description: z.string().optional(),
});

export const googleUserProfileSchema = z.object({
  sub: z.string({ required_error: 'sub is required' }),
  name: z.string({ required_error: 'name is required' }),
  given_name: z.string().optional(),
  family_name: z.string().optional(),
  picture: z.string().optional(),
  email: z
    .string({ required_error: 'email is required' })
    .email('Invalid email address format'),
  email_verified: z.boolean().or(
    z.string().transform((val) => val === 'true')
  ),
  locale: z.string().optional(),
});

export const pkceSchema = z.object({
  codeVerifier: z
    .string()
    .min(43, 'codeVerifier must be at least 43 characters long')
    .max(128, 'codeVerifier cannot exceed 128 characters'),
  codeChallenge: z
    .string()
    .min(43, 'codeChallenge must be at least 43 characters long')
    .max(128, 'codeChallenge cannot exceed 128 characters'),
});

export type GoogleEnvInput = z.infer<typeof googleEnvSchema>;
export type GoogleAuthUrlOptionsInput = z.infer<typeof googleAuthUrlOptionsSchema>;
export type GoogleCallbackQueryInput = z.infer<typeof googleCallbackQuerySchema>;
export type GoogleUserProfileInput = z.infer<typeof googleUserProfileSchema>;
export type PKCEInput = z.infer<typeof pkceSchema>;
