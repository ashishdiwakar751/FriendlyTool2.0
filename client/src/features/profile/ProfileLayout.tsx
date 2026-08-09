import React from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Shield,
  Sliders,
  Link,
  Key,
  Activity,
  Download,
  Smartphone,
  Bell,
  CreditCard,
  HardDrive,
  Grid,
  ChevronRight,
} from 'lucide-react';
import type { ProfileLayoutProps } from './profile.interface.js';
import type { ProfileTab } from './profile.types.js';

interface NavigationTab {
  id: ProfileTab;
  label: string;
  icon: React.ElementType;
  badge?: string;
  category: 'account' | 'security' | 'activity' | 'system';
}

const NAV_TABS: NavigationTab[] = [
  { id: 'overview', label: 'Overview', icon: Grid, category: 'account' },
  { id: 'personal', label: 'Personal Information', icon: User, category: 'account' },
  { id: 'security', label: 'Security & 2FA', icon: Shield, category: 'security' },
  { id: 'preferences', label: 'Preferences', icon: Sliders, category: 'system' },
  { id: 'connected', label: 'Connected Accounts', icon: Link, category: 'security' },
  { id: 'apikeys', label: 'API Keys', icon: Key, category: 'security' },
  { id: 'usage', label: 'Usage History', icon: Activity, category: 'activity' },
  { id: 'downloads', label: 'Downloads History', icon: Download, category: 'activity' },
  { id: 'sessions', label: 'Active Sessions', icon: Smartphone, category: 'security' },
  { id: 'notifications', label: 'Notifications', icon: Bell, category: 'system' },
  { id: 'billing', label: 'Billing & Plan', icon: CreditCard, badge: 'Pro', category: 'account' },
  { id: 'storage', label: 'Storage Usage', icon: HardDrive, category: 'activity' },
];

export const ProfileLayout: React.FC<ProfileLayoutProps> = ({
  children,
  activeTab,
  onSelectTab,
  user,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Top Breadcrumb & Mobile Tab Selector */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2">
        <div className="flex items-center justify-between gap-4 text-xs font-medium text-slate-500 dark:text-slate-400 mb-4">
          <div className="flex items-center gap-2">
            <span>Dashboard</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-900 dark:text-slate-100 font-semibold">User Profile Settings</span>
          </div>
          {user?.planTier && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              {user.planTier} Plan
            </span>
          )}
        </div>

        {/* Mobile Horizontal Scrollable Tabs */}
        <div className="lg:hidden flex overflow-x-auto gap-2 pb-3 no-scrollbar scroll-smooth">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`ml-1 px-1.5 py-0.2 rounded text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Left Sidebar Navigation */}
          <aside className="hidden lg:block lg:col-span-3 space-y-6 sticky top-6">
            <div className="bg-white dark:bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Account Settings
              </div>
              <nav className="mt-1 space-y-1">
                {NAV_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => onSelectTab(tab.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 font-semibold'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 transition-colors ${
                            isActive
                              ? 'text-white'
                              : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                          }`}
                        />
                        <span>{tab.label}</span>
                      </div>
                      {tab.badge && (
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Right Main Content Area with Animation */}
          <main className="lg:col-span-9 space-y-6">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default ProfileLayout;
