import React, { useState } from 'react';
import { Sliders, Sun, Moon, Monitor, Globe, FileText, Volume2, Sparkles, CheckCircle2, Loader2 } from 'lucide-react';
import type { PreferencesProps } from './profile.interface.js';
import type { UserPreferencesData } from './profile.types.js';
import type { ThemeMode } from '../../types/app.types.js';

export const Preferences: React.FC<PreferencesProps> = ({
  preferences,
  onUpdatePreferences,
  isLoading: externalIsLoading,
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(preferences?.themeMode || 'system');
  const [language, setLanguage] = useState(preferences?.language || 'en');
  const [autoSave, setAutoSave] = useState(preferences?.autoSave ?? true);
  const [defaultFormat, setDefaultFormat] = useState(preferences?.defaultOutputFormat || 'pdf');
  const [compactView, setCompactView] = useState(preferences?.compactView ?? false);
  const [enableAnimations, setEnableAnimations] = useState(preferences?.enableAnimations ?? true);
  const [soundEffects, setSoundEffects] = useState(preferences?.soundEffects ?? true);

  const handleSave = async (overrides?: Partial<UserPreferencesData>) => {
    setIsSaving(true);
    setFeedback(null);
    try {
      const payload: Partial<UserPreferencesData> = {
        themeMode: theme,
        language,
        autoSave,
        defaultOutputFormat: defaultFormat,
        compactView,
        enableAnimations,
        soundEffects,
        ...overrides,
      };
      await onUpdatePreferences(payload);
      setFeedback('Preferences saved successfully.');
      setTimeout(() => setFeedback(null), 3000);
    } catch {
      setFeedback('Failed to save preferences.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleThemeSelect = (selectedTheme: ThemeMode) => {
    setTheme(selectedTheme);
    handleSave({ themeMode: selectedTheme });
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-indigo-500" />
            Application Preferences & Customization
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Customize display mode, language, tool default behaviors, and sound cues.
          </p>
        </div>

        {feedback && (
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-4 h-4" />
            {feedback}
          </span>
        )}
      </div>

      {/* 1. Theme Mode Picker */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Appearance Theme
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Light Theme Card */}
          <button
            type="button"
            onClick={() => handleThemeSelect('light')}
            className={`p-4 rounded-2xl border flex items-center gap-4 transition-all text-left ${
              theme === 'light'
                ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-slate-800'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40'
            }`}
          >
            <div className="p-3 rounded-xl bg-amber-100 text-amber-600">
              <Sun className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Light Mode</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Clean, high-contrast light UI</div>
            </div>
          </button>

          {/* Dark Theme Card */}
          <button
            type="button"
            onClick={() => handleThemeSelect('dark')}
            className={`p-4 rounded-2xl border flex items-center gap-4 transition-all text-left ${
              theme === 'dark'
                ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-slate-800'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40'
            }`}
          >
            <div className="p-3 rounded-xl bg-indigo-950 text-indigo-400">
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Dark Mode</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Sleek, low-light dark aesthetic</div>
            </div>
          </button>

          {/* System Theme Card */}
          <button
            type="button"
            onClick={() => handleThemeSelect('system')}
            className={`p-4 rounded-2xl border flex items-center gap-4 transition-all text-left ${
              theme === 'system'
                ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-slate-800'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40'
            }`}
          >
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">System Sync</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Match operating system preference</div>
            </div>
          </button>
        </div>
      </div>

      {/* 2. Language & Output Defaults */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        {/* Language Picker */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Interface Language
          </label>
          <div className="relative">
            <Globe className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <select
              value={language}
              onChange={(e) => {
                const val = e.target.value as any;
                setLanguage(val);
                handleSave({ language: val });
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500"
            >
              <option value="en">English (US)</option>
              <option value="es">Español (Spanish)</option>
              <option value="fr">Français (French)</option>
              <option value="de">Deutsch (German)</option>
              <option value="zh">中文 (Chinese)</option>
              <option value="ja">日本語 (Japanese)</option>
            </select>
          </div>
        </div>

        {/* Default Output Format */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Default Export Format
          </label>
          <div className="relative">
            <FileText className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <select
              value={defaultFormat}
              onChange={(e) => {
                setDefaultFormat(e.target.value);
                handleSave({ defaultOutputFormat: e.target.value });
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500"
            >
              <option value="pdf">PDF Document (.pdf)</option>
              <option value="png">PNG Image (.png)</option>
              <option value="jpg">JPEG Image (.jpg)</option>
              <option value="txt">Plain Text (.txt)</option>
              <option value="docx">Word Document (.docx)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Toggles Grid */}
      <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800">
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">Auto-Save Working Drafts</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Automatically preserve unsaved changes in local workspace</div>
          </div>
          <input
            type="checkbox"
            checked={autoSave}
            onChange={(e) => {
              setAutoSave(e.target.checked);
              handleSave({ autoSave: e.target.checked });
            }}
            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800">
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">Enable Framer Motion UI Animations</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Smooth page transitions, micro-animations, and tab effects</div>
          </div>
          <input
            type="checkbox"
            checked={enableAnimations}
            onChange={(e) => {
              setEnableAnimations(e.target.checked);
              handleSave({ enableAnimations: e.target.checked });
            }}
            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800">
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">Audio & Sound Cues</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Play subtle sound feedback upon file processing completion</div>
          </div>
          <input
            type="checkbox"
            checked={soundEffects}
            onChange={(e) => {
              setSoundEffects(e.target.checked);
              handleSave({ soundEffects: e.target.checked });
            }}
            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};

export default Preferences;
