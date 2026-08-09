import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
// NOTE: We'll need to import the actual rootReducer from the store once tests are written
// import { rootReducer } from '../store';

// A generic wrapper for tests
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  // Create a dummy store for now if rootReducer is not available
  const store = configureStore({
    reducer: (state = {}) => state,
  });

  return (
    <Provider store={store}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </Provider>
  );
};

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) => render(ui, { wrapper: AllTheProviders, ...options });

export * from '@testing-library/react';
export { customRender as render };
