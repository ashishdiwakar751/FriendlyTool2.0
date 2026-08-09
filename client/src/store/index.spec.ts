import { describe, it, expect } from 'vitest';
import { store } from './index.js';

describe('Redux Store', () => {
  it('should configure store with rootReducer', () => {
    const state = store.getState();
    expect(state).toBeDefined();
    expect(state.app).toBeDefined();
    expect(state.auth).toBeDefined();
    expect(state.auth.isInitializing).toBe(true); // Default is true in auth slice
  });

  it('should be able to dispatch actions', () => {
    store.dispatch({ type: 'auth/setLoading', payload: true });
    const state = store.getState();
    expect(state.auth.isLoading).toBe(true);
  });
});
