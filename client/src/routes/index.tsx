import React, { Suspense } from 'react';
import { createBrowserRouter, RouterProvider, Navigate, Outlet } from 'react-router-dom';
import ProtectedRoute from '../features/auth/ProtectedRoute';

// Layouts (only ones used as route elements)
const DashboardLayout = React.lazy(() => import('../features/dashboard/DashboardLayout'));
const AdminLayout = React.lazy(() => import('../features/admin/AdminLayout'));

// Pages (Lazy Loaded)
const LandingPage = React.lazy(() => import('../features/landing/LandingPage'));
const DashboardPage = React.lazy(() => import('../features/dashboard/DashboardPage'));
const AdminDashboardPage = React.lazy(() => import('../features/admin/AdminDashboardPage'));
const AdminUsersPage = React.lazy(() => import('../features/admin/UsersPage'));
const AdminToolAnalyticsPage = React.lazy(() => import('../features/admin/ToolAnalyticsPage'));
const AdminFileAnalyticsPage = React.lazy(() => import('../features/admin/FileAnalyticsPage'));
const AdminLogsPage = React.lazy(() => import('../features/admin/LogsPage'));
const AdminFeedbackPage = React.lazy(() => import('../features/admin/FeedbackPage'));
const AdminSettingsPage = React.lazy(() => import('../features/admin/SettingsPage'));
const ProfilePage = React.lazy(() => import('../features/profile/ProfilePage'));
const LoginPage = React.lazy(() => import('../features/auth/LoginPage'));
const RegisterPage = React.lazy(() => import('../features/auth/RegisterPage'));
const ForgotPasswordPage = React.lazy(() => import('../features/auth/ForgotPasswordPage'));
const ResetPasswordPage = React.lazy(() => import('../features/auth/ResetPasswordPage'));
const VerifyEmailPage = React.lazy(() => import('../features/auth/VerifyEmailPage'));
const GoogleCallbackPage = React.lazy(() => import('../features/auth/GoogleCallbackPage'));
const PdfHomePage = React.lazy(() => import('../features/pdf/PdfHomePage'));
const ImageHomePage = React.lazy(() => import('../features/image/ImageHomePage'));
const AiHomePage = React.lazy(() => import('../features/ai/AiHomePage'));
const BillingPage = React.lazy(() => import('../features/billing/BillingPage'));

const Loader = () => <div>Loading...</div>;

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <Suspense fallback={<Loader />}>
        <LandingPage />
      </Suspense>
    ),
  },
  {
    path: '/login',
    element: (
      <Suspense fallback={<Loader />}>
        <LoginPage />
      </Suspense>
    ),
  },
  {
    path: '/register',
    element: (
      <Suspense fallback={<Loader />}>
        <RegisterPage />
      </Suspense>
    ),
  },
  {
    path: '/forgot-password',
    element: (
      <Suspense fallback={<Loader />}>
        <ForgotPasswordPage />
      </Suspense>
    ),
  },
  {
    path: '/reset-password',
    element: (
      <Suspense fallback={<Loader />}>
        <ResetPasswordPage />
      </Suspense>
    ),
  },
  {
    path: '/verify-email',
    element: (
      <Suspense fallback={<Loader />}>
        <VerifyEmailPage />
      </Suspense>
    ),
  },
  {
    path: '/auth/google/callback',
    element: (
      <Suspense fallback={<Loader />}>
        <GoogleCallbackPage />
      </Suspense>
    ),
  },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <Suspense fallback={<Loader />}>
          <DashboardLayout />
        </Suspense>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'history', element: <DashboardPage focusSection="history" /> },
      { path: 'analytics', element: <DashboardPage focusSection="analytics" /> },
      { path: 'storage', element: <DashboardPage focusSection="storage" /> },
    ]
  },
  {
    path: '/pdf',
    element: (
      <ProtectedRoute>
        <Suspense fallback={<Loader />}>
          <Outlet />
        </Suspense>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <PdfHomePage /> },
      { path: ':toolId', element: <PdfHomePage /> },
    ]
  },
  {
    path: '/image',
    element: (
      <ProtectedRoute>
        <Suspense fallback={<Loader />}>
          <Outlet />
        </Suspense>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <ImageHomePage /> },
      { path: ':toolId', element: <ImageHomePage /> },
    ]
  },
  {
    path: '/ai',
    element: (
      <ProtectedRoute>
        <Suspense fallback={<Loader />}>
          <Outlet />
        </Suspense>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AiHomePage /> },
      { path: ':toolId', element: <AiHomePage /> },
    ]
  },
  {
    path: '/billing',
    element: (
      <ProtectedRoute>
        <Suspense fallback={<Loader />}>
          <BillingPage />
        </Suspense>
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute requiredRole="admin">
        <Suspense fallback={<Loader />}>
          <AdminLayout />
        </Suspense>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: 'dashboard', element: <AdminDashboardPage /> },
      { path: 'users', element: <AdminUsersPage /> },
      { path: 'tools', element: <AdminToolAnalyticsPage /> },
      { path: 'storage', element: <AdminFileAnalyticsPage /> },
      { path: 'files', element: <AdminFileAnalyticsPage /> },
      { path: 'logs', element: <AdminLogsPage /> },
      { path: 'feedback', element: <AdminFeedbackPage /> },
      { path: 'settings', element: <AdminSettingsPage /> },
    ]
  },
  {
    path: '/profile',
    element: (
      <ProtectedRoute>
        <Suspense fallback={<Loader />}>
          <ProfilePage />
        </Suspense>
      </ProtectedRoute>
    ),
  },
  {
    path: '/settings',
    element: (
      <ProtectedRoute>
        <Suspense fallback={<Loader />}>
          <ProfilePage />
        </Suspense>
      </ProtectedRoute>
    ),
  },
  {
    path: '*',
    element: <Navigate to="/" replace />
  }
]);

export const AppRouter = () => {
  return <RouterProvider router={router} />;
};

