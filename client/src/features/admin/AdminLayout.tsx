/**
 * Admin Panel UI - Root Layout Wrapper
 * Phase 10.8 — Admin Panel UI
 */

import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar.js';
import { AdminTopbar } from './AdminTopbar.js';
import { adminService } from './admin.service.js';
import type { SystemStatusSummary, AdminRole } from './admin.types.js';
import { useAuth } from '../auth/auth.hooks.js';

interface AdminLayoutProps {
  children?: React.ReactNode;
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  children,
  currentPath,
  onNavigate,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const activePath = currentPath || location.pathname;
  const handleNavigate = onNavigate || ((path: string) => navigate(path));

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [systemStatus, setSystemStatus] = useState<SystemStatusSummary | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchStatus = async () => {
    setIsRefreshing(true);
    try {
      const status = await adminService.getSystemStatus();
      setSystemStatus(status);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const stopPolling = adminService.startPolling(fetchStatus, 30000);
    return () => stopPolling();
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className={`min-h-screen font-sans bg-slate-950 text-slate-100 flex ${theme}`}>
      {/* Sidebar Navigation */}
      <AdminSidebar
        currentPath={activePath}
        onNavigate={handleNavigate}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        userRole={(user?.role as AdminRole) || 'super_admin'}
        userName={user?.name}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <AdminTopbar
          onOpenMobileMenu={() => setIsMobileOpen(true)}
          systemStatus={systemStatus}
          onRefresh={fetchStatus}
          isRefreshing={isRefreshing}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        {/* Dynamic Page Container */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto space-y-6">{children || <Outlet />}</div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
