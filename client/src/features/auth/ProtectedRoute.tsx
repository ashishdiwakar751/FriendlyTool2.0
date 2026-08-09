import React from 'react';
import { Navigate, useLocation, Outlet, useNavigate } from 'react-router-dom';
import type { UserRole, Permission } from '../../types/app.types.js';
import { useAuth } from './auth.hooks.js';

export interface ProtectedRouteProps {
  requiredRole?: UserRole | UserRole[];
  requiredPermission?: Permission | Permission[];
  redirectTo?: string;
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  requiredRole,
  requiredPermission,
  redirectTo = '/login',
  children,
}) => {
  const { isAuthenticated, isInitializing, checkAccess, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Loading Screen while session auto-login is restoring
  if (isInitializing) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-white">
        <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <p className="text-slate-400 text-sm font-medium">Verifying authentication...</p>
      </div>
    );
  }

  // Unauthenticated user redirect
  if (!isAuthenticated || !user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // Role and Permission Access Guard
  const hasAccess = checkAccess(requiredRole, requiredPermission);

  if (!hasAccess) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-white px-4">
        <div className="max-w-md w-full backdrop-blur-xl bg-slate-900/80 border border-slate-800 p-8 rounded-2xl text-center shadow-2xl">
          <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <span className="text-red-400 font-bold text-2xl">403</span>
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
          <p className="text-slate-400 text-sm mb-6">
            You do not have permission to view this resource. Please contact your administrator if you believe this is an error.
          </p>
          <div className="flex gap-4 justify-center">
            <button
              type="button"
              onClick={() => window.history.back()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors"
            >
              Go Back
            </button>
            <button
              type="button"
              onClick={() => navigate(user?.role === 'admin' ? '/admin' : '/dashboard')}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
