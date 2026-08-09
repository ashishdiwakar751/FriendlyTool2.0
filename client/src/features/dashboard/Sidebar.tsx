import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  FileArchive,
  Sparkles,
  Image as ImageIcon,
  History,
  BarChart3,
  Settings,
  HelpCircle,
  X,
  Zap,
  HardDrive,
  LogOut,
  User as UserIcon,
  CreditCard,
} from 'lucide-react';
import type { SidebarProps } from './dashboard.interface.js';
import { useAuth } from '../auth/auth.hooks.js';

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  activeNavItem,
  onSelectNavItem,
  queueCount = 0,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, route: '/dashboard' },
    { id: 'pdf-tools', label: 'PDF Tools', icon: FileArchive, route: '/pdf' },
    { id: 'image-tools', label: 'Image Tools', icon: ImageIcon, route: '/image' },
    { id: 'ai-tools', label: 'AI Suite', icon: Sparkles, route: '/ai', badge: 'AI' },
    { id: 'history', label: 'File History', icon: History, route: '/dashboard/history' },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, route: '/dashboard/analytics' },
    { id: 'storage', label: 'Storage', icon: HardDrive, route: '/dashboard/storage' },
  ];

  const secondaryItems = [
    { id: 'billing', label: 'Billing', icon: CreditCard, route: '/billing' },
    { id: 'settings', label: 'Settings', icon: Settings, route: '/settings' },
    { id: 'help', label: 'Help & Support', icon: HelpCircle, route: '/profile' },
  ];

  const handleNavClick = (id: string, route: string) => {
    onSelectNavItem(id);
    onClose();
    if (route) {
      navigate(route);
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-slate-950/90 backdrop-blur-2xl border-r border-slate-800/80 w-64 text-slate-200 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-slate-900">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <span className="text-white font-bold text-xl tracking-wider">FT</span>
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold text-white tracking-tight">FriendlyTool</span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
              Pro Dashboard
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Navigation Links */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6 scrollbar-none">
        <div>
          <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </span>
          <div className="mt-2 space-y-1">
            {navItems.map((item) => {
              const IconComponent = item.icon;
              const isActive = activeNavItem === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id, item.route)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <IconComponent className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span className="text-[10px] font-extrabold bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-500/30">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Processing Queue Status Banner */}
        {queueCount > 0 && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-amber-400 font-semibold">
              <Zap className="w-4 h-4 animate-pulse" />
              <span>Queue Processing</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
              {queueCount} active
            </span>
          </div>
        )}

        {/* Preferences / Support */}
        <div>
          <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            System & Support
          </span>
          <div className="mt-2 space-y-1">
            {secondaryItems.map((item) => {
              const IconComponent = item.icon;
              const isActive = activeNavItem === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id, item.route)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-xs transition-all ${
                    isActive
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                  }`}
                >
                  <IconComponent className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Profile Footer */}
      <div className="p-4 border-t border-slate-900 bg-slate-950/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-white shrink-0 text-sm">
            {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex flex-col">
            <span className="text-xs font-bold text-white truncate">{user?.name || 'User Account'}</span>
            <span className="text-[11px] text-slate-400 truncate">{user?.email || 'user@friendlytool.com'}</span>
          </div>
        </div>

        <button
          onClick={() => logout()}
          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block fixed left-0 top-0 bottom-0 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Slide-over */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative z-10 h-full"
            >
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;
