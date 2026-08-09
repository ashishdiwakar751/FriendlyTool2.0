import React from 'react';
import { Outlet, Link } from 'react-router-dom';

interface AuthLayoutProps {
  children?: React.ReactNode;
  title?: string;
  subtitle?: string;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  title = 'FriendlyTool',
  subtitle = 'Empowering your SaaS workflow with modern AI & tools',
}) => {
  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white font-sans antialiased relative overflow-hidden">
      {/* Background ambient glowing gradients */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -right-40 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Logo Bar */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-200">
            <span className="text-white font-bold text-xl tracking-wider">FT</span>
          </div>
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400">
            FriendlyTool
          </span>
        </Link>

        <div className="flex items-center gap-4 text-sm font-medium text-slate-400">
          <Link to="/help" className="hover:text-indigo-400 transition-colors">
            Help
          </Link>
          <Link to="/contact" className="hover:text-indigo-400 transition-colors">
            Contact Support
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 z-10 w-full">
        <div className="w-full max-w-md">
          <div className="backdrop-blur-xl bg-slate-900/70 border border-slate-800/80 rounded-2xl p-8 shadow-2xl shadow-indigo-950/50">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
              <p className="text-slate-400 text-sm mt-2">{subtitle}</p>
            </div>

            {/* Content outlet or explicit children */}
            {children || <Outlet />}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-6 py-6 text-center text-xs text-slate-500 z-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-900">
        <p>© {new Date().getFullYear()} FriendlyTool Inc. All rights reserved.</p>
        <div className="flex items-center gap-6">
          <Link to="/privacy" className="hover:text-slate-400 transition-colors">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-slate-400 transition-colors">
            Terms of Service
          </Link>
          <Link to="/security" className="hover:text-slate-400 transition-colors">
            Security
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default AuthLayout;
