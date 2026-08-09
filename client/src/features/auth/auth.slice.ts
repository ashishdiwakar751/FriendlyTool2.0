import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { AuthState, AuthUser } from './auth.types.js';

const initialState: AuthState = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,
  isInitializing: true,
  error: null,
  rememberMe: false,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        user: AuthUser;
        accessToken?: string;
        rememberMe?: boolean;
      }>
    ) => {
      const { user, accessToken, rememberMe } = action.payload;
      state.user = user;
      if (accessToken) {
        state.accessToken = accessToken;
      }
      if (rememberMe !== undefined) {
        state.rememberMe = rememberMe;
      }
      state.isAuthenticated = true;
      state.isLoading = false;
      state.isInitializing = false;
      state.error = null;
    },
    setAccessToken: (state, action: PayloadAction<string | null>) => {
      state.accessToken = action.payload;
      if (action.payload && state.user) {
        state.isAuthenticated = true;
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    setInitializing: (state, action: PayloadAction<boolean>) => {
      state.isInitializing = action.payload;
    },
    setRememberMe: (state, action: PayloadAction<boolean>) => {
      state.rememberMe = action.payload;
    },
    logoutState: (state) => {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.isInitializing = false;
      state.error = null;
    },
  },
});

export const {
  setCredentials,
  setAccessToken,
  setLoading,
  setError,
  setInitializing,
  setRememberMe,
  logoutState,
} = authSlice.actions;

export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) => state.auth.isAuthenticated;
export const selectAuthLoading = (state: { auth: AuthState }) => state.auth.isLoading;
export const selectAuthInitializing = (state: { auth: AuthState }) => state.auth.isInitializing;
export const selectAuthError = (state: { auth: AuthState }) => state.auth.error;
export const selectUserRole = (state: { auth: AuthState }) => state.auth.user?.role ?? 'guest';
export const selectAccessToken = (state: { auth: AuthState }) => state.auth.accessToken;
export const selectRememberMe = (state: { auth: AuthState }) => state.auth.rememberMe;

export default authSlice.reducer;
