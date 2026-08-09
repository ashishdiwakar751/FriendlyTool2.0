/**
 * Admin Panel UI - Settings & Feature Flags Page
 * System configuration, maintenance mode toggling, security settings, feature flags.
 * Phase 10.8 — Admin Panel UI
 */

import React, { useState, useEffect } from 'react';
import { Sliders, Shield, AlertTriangle, ToggleLeft, ToggleRight, Save, Mail, Server } from 'lucide-react';
import { adminService } from './admin.service.js';
import type { SystemSettings } from './admin.types.js';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const s = await adminService.getSettings();
        setSettings(s);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const handleToggleFlag = async (flagKey: string, currentEnabled: boolean) => {
    if (settings) {
      const updated = await adminService.toggleFeatureFlag(flagKey, !currentEnabled);
      setSettings({ ...updated });
    }
  };

  const handleToggleMaintenance = async (current: boolean) => {
    if (settings) {
      const updated = await adminService.setMaintenanceMode(!current);
      setSettings({ ...updated });
    }
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (settings) {
      await adminService.updateSettings(settings);
    }
  };

  if (isLoading || !settings) {
    return <div className="p-8 text-center text-slate-500 animate-pulse">Loading system configuration...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">System Settings & Feature Flags</h1>
          <p className="text-xs text-slate-400 mt-1">Configure global application parameters, feature toggles, and security bounds</p>
        </div>
      </div>

      {/* Maintenance Mode Alert Banner */}
      <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
        settings.maintenance.enabled
          ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
          : 'bg-slate-900 border-slate-800 text-slate-300'
      }`}>
        <div className="flex items-center gap-3">
          <AlertTriangle className={`w-6 h-6 ${settings.maintenance.enabled ? 'text-amber-400 animate-bounce' : 'text-slate-500'}`} />
          <div>
            <div className="font-bold text-sm text-white">Maintenance Mode Status</div>
            <div className="text-xs text-slate-400">
              {settings.maintenance.enabled
                ? 'Platform is currently restricted. Non-admin users will see maintenance notice.'
                : 'All system services are operational and accessible to the public.'}
            </div>
          </div>
        </div>
        <button
          onClick={() => handleToggleMaintenance(settings.maintenance.enabled)}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            settings.maintenance.enabled
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-lg shadow-amber-500/20'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          {settings.maintenance.enabled ? 'Deactivate Maintenance' : 'Activate Maintenance'}
        </button>
      </div>

      {/* Feature Flags Grid */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Sliders className="w-5 h-5 text-indigo-400" /> Platform Feature Flags
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {settings.featureFlags.map((flag) => (
            <div
              key={flag.key}
              className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3"
            >
              <div>
                <div className="font-semibold text-xs text-white">{flag.name}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{flag.description}</div>
              </div>
              <button
                onClick={() => handleToggleFlag(flag.key, flag.enabled)}
                className={`p-1 rounded-lg transition-colors ${flag.enabled ? 'text-indigo-400' : 'text-slate-600'}`}
              >
                {flag.enabled ? <ToggleRight className="w-7 h-7 text-indigo-500" /> : <ToggleLeft className="w-7 h-7" />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* General & Security Settings Form */}
      <form onSubmit={handleSaveGeneral} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Shield className="w-5 h-5 text-indigo-400" /> Security & Platform Bounds
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Application Display Name</label>
            <input
              type="text"
              value={settings.appName}
              onChange={(e) => setSettings({ ...settings, appName: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Support Email</label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Max Upload File Size (MB)</label>
            <input
              type="number"
              value={settings.maxFileUploadSizeMB}
              onChange={(e) => setSettings({ ...settings, maxFileUploadSizeMB: Number(e.target.value) })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Rate Limit (req/min)</label>
            <input
              type="number"
              value={settings.security.rateLimitRequestsPerMin}
              onChange={(e) => setSettings({
                ...settings,
                security: { ...settings.security, rateLimitRequestsPerMin: Number(e.target.value) }
              })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-800">
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow-lg shadow-indigo-600/30"
          >
            <Save className="w-4 h-4" /> Save System Settings
          </button>
        </div>
      </form>
    </div>
  );
};

export default SettingsPage;
