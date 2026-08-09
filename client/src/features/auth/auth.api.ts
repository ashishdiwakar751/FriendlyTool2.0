import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getApiBaseUrl } from '../../utils/oauth.js';
import type { ApiResponse } from '../../types/app.types.js';
import type {
  AuthUser,
  AuthResponseData,
  LoginCredentials,
  RegisterCredentials,
  ForgotPasswordCredentials,
  ResetPasswordCredentials,
  VerifyEmailCredentials,
  GoogleAuthResponse,
} from './auth.types.js';
import type { AuthState } from './auth.types.js';

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${getApiBaseUrl().replace(/\/$/, '')}/auth`,
    credentials: 'include',
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as { auth?: AuthState };
      const token = state.auth?.accessToken;
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['User', 'Auth'],
  endpoints: (builder) => ({
    login: builder.mutation<ApiResponse<AuthResponseData>, LoginCredentials>({
      query: (credentials) => ({
        url: '/login',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['User'],
    }),

    register: builder.mutation<ApiResponse<AuthResponseData>, RegisterCredentials>({
      query: (credentials) => ({
        url: '/register',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['User'],
    }),

    forgotPassword: builder.mutation<ApiResponse<{ message: string }>, ForgotPasswordCredentials>({
      query: (credentials) => ({
        url: '/forgot-password',
        method: 'POST',
        body: credentials,
      }),
    }),

    resetPassword: builder.mutation<ApiResponse<{ message: string }>, ResetPasswordCredentials>({
      query: (credentials) => ({
        url: '/reset-password',
        method: 'POST',
        body: credentials,
      }),
    }),

    verifyEmail: builder.mutation<ApiResponse<{ message: string }>, VerifyEmailCredentials>({
      query: (credentials) => ({
        url: '/verify-email',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['User'],
    }),

    getGoogleLoginUrl: builder.query<ApiResponse<GoogleAuthResponse>, void>({
      query: () => ({
        url: '/google',
        method: 'GET',
      }),
    }),

    handleGoogleCallback: builder.mutation<ApiResponse<AuthResponseData>, { code: string; state?: string }>({
      query: (params) => ({
        url: '/google/callback',
        method: 'POST',
        body: params,
      }),
      invalidatesTags: ['User'],
    }),

    refreshToken: builder.mutation<ApiResponse<{ accessToken: string }>, void>({
      query: () => ({
        url: '/refresh',
        method: 'POST',
      }),
    }),

    logout: builder.mutation<ApiResponse<{ message: string }>, void>({
      query: () => ({
        url: '/logout',
        method: 'POST',
      }),
      invalidatesTags: ['User'],
    }),

    getCurrentUser: builder.query<ApiResponse<AuthUser>, void>({
      query: () => ({
        url: '/me',
        method: 'GET',
      }),
      providesTags: ['User'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyEmailMutation,
  useGetGoogleLoginUrlQuery,
  useLazyGetGoogleLoginUrlQuery,
  useHandleGoogleCallbackMutation,
  useRefreshTokenMutation,
  useLogoutMutation,
  useGetCurrentUserQuery,
  useLazyGetCurrentUserQuery,
} = authApi;
