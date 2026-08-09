import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Sparkles, Moon, Sun, Menu, Layers } from 'lucide-react';
import type { PdfLayoutProps } from './pdf.interface.js';
import type { PdfCategoryType } from './pdf.types.js';
import { pdfService } from './pdf.service.js';
import { appFoundationService } from '../../services/app.service.js';
import PdfSidebar from './PdfSidebar.js';

export const PdfLayout: React.FC<PdfLayoutProps> = ({
  children,
  activeCategory = 'all',
  onSelectCategory,
  queueCount = 0,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<PdfCategoryType>(activeCategory);
  const [isDark, setIsDark] = useState(() => appFoundationService.getTheme() === 'dark');

  const categories = pdfService.getCategories();

  const handleCategorySelect = (cat: PdfCategoryType) => {
    setCurrentCategory(cat);
    if (onSelectCategory) {
      onSelectCategory(cat);
    }
  };

  const toggleTheme = () => {
    const nextTheme = appFoundationService.toggleTheme();
    setIsDark(nextTheme === 'dark');
  };

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Top Bar Navigation */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
        isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white/80 border-slate-200'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`p-2 rounded-lg lg:hidden transition-colors ${
                isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'
              }`}
              aria-label="Toggle Navigation Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 via-red-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-rose-500 to-amber-500 bg-clip-text text-transparent">
                    PDF Studio
                  </span>
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500 border border-rose-500/20">
                    Pro
                  </span>
                </div>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  31 Professional PDF & AI Tools
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {queueCount > 0 && (
              <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                <Layers className="w-3.5 h-3.5 animate-pulse" />
                <span>Queue ({queueCount})</span>
              </div>
            )}

            <button
              onClick={toggleTheme}
              className={`p-2 rounded-xl border transition-all ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-sm'
              }`}
              title="Toggle Theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button className="hidden sm:flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white font-medium text-xs shadow-md shadow-rose-500/20 hover:opacity-95 transition-opacity">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Features</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout with Sidebar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0">
          <PdfSidebar
            isOpen={true}
            onClose={() => {}}
            activeCategory={currentCategory}
            onSelectCategory={handleCategorySelect}
            categories={categories}
          />
        </aside>

        {/* Mobile Sidebar Overlay */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSidebarOpen(false)}
                className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
              />
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className={`fixed top-0 left-0 bottom-0 z-50 w-72 p-4 border-r ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                } lg:hidden`}
              >
                <PdfSidebar
                  isOpen={sidebarOpen}
                  onClose={() => setSidebarOpen(false)}
                  activeCategory={currentCategory}
                  onSelectCategory={(cat) => {
                    handleCategorySelect(cat);
                    setSidebarOpen(false);
                  }}
                  categories={categories}
                />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">{children || <Outlet />}</main>
      </div>
    </div>
  );
};

export default PdfLayout;
