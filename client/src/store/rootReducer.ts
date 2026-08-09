import { combineReducers } from '@reduxjs/toolkit';
import authReducer from '../features/auth/auth.slice.js';

// Assuming slices are created per feature, we can combine them here.
// For integration, we'll setup an empty rootReducer and they can be populated later.
export const rootReducer = combineReducers({
  // Add feature reducers here, e.g., auth: authReducer
  app: (state = {}) => state,
  auth: authReducer,
});
