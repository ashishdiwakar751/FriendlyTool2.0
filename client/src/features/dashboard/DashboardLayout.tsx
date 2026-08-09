import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.js';
import type { DashboardLayoutProps } from './dashboard.interface.js';

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  activeNavItem = 'overview',
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentNav, setCurrentNav] = useState(activeNavItem);

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white font-sans antialiased relative overflow-x-hidden flex">
      {/* Background glowing ambient gradients */}
      <div className="fixed -top-40 -left-40 w-[30rem] h-[30rem] bg-indigo-600/15 rounded-full blur-3xl pointer-events-none z-0" />
      <div className="fixed top-1/3 -right-40 w-[30rem] h-[30rem] bg-purple-600/15 rounded-full blur-3xl pointer-events-none z-0" />
      <div className="fixed -bottom-40 left-1/3 w-[30rem] h-[30rem] bg-blue-600/15 rounded-full blur-3xl pointer-events-none z-0" />

      {/* Sidebar navigation */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeNavItem={currentNav}
        onSelectNavItem={(item) => setCurrentNav(item)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 z-10">
        {children || <Outlet />}
      </div>
    </div>
  );
};

export default DashboardLayout;
