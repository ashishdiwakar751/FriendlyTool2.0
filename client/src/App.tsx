import React from 'react';
import { Provider } from 'react-redux';
import { store } from './store';
import { AppRouter } from './routes';
import { useAutoLogin } from './features/auth/auth.hooks.js';

const AuthInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useAutoLogin();
  return <>{children}</>;
};

function App() {
  return (
    <Provider store={store}>
      <AuthInitializer>
        <AppRouter />
      </AuthInitializer>
    </Provider>
  );
}

export default App;
