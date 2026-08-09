import { describe, it, expect } from 'vitest';
import { rootReducer } from './rootReducer.js';
import { createStore } from 'redux';

describe('Root Reducer', () => {
  it('should initialize with default state', () => {
    const store = createStore(rootReducer);
    const state = store.getState();
    
    expect(state).toBeDefined();
    expect(state.app).toBeDefined();
    expect(state.auth).toBeDefined();
    expect(state.auth.isAuthenticated).toBe(false); // Verify auth initial state
  });
});
