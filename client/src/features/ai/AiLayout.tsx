import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, Sparkles } from 'lucide-react';
import { AiSidebar } from './AiSidebar.js';
import { AiToolbar } from './AiToolbar.js';
import { aiService } from './ai.service.js';
import type { AiLayoutProps } from './ai.interface.js';
import type { AiCategoryType, AiProviderId, AiProvider, AiModel } from './ai.types.js';

export const AiLayout: React.FC<AiLayoutProps> = ({
  children,
  activeCategory = 'all',
  onSelectCategory = () => {},
  searchQuery = '',
  onSearchChange = () => {},
  activeProviderId = 'gemini',
  onProviderChange = () => {},
  activeModelId = 'gemini-2.5-flash',
  onModelChange = () => {},
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const categories = aiService.getCategories();
  const [providers, setProviders] = useState<AiProvider[]>([]);
  const [models, setModels] = useState<AiModel[]>([]);

  useEffect(() => {
    aiService.getProviders().then((pList) => setProviders(pList));
  }, []);

  useEffect(() => {
    aiService.getModelsByProvider(activeProviderId).then((mList) => setModels(mList));
  }, [activeProviderId]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Sidebar */}
      <AiSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeCategory={activeCategory}
        onSelectCategory={onSelectCategory}
        categories={categories}
        activeProviderId={activeProviderId}
        onProviderChange={onProviderChange}
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl bg-slate-900 text-slate-400 hover:text-slate-100 border border-slate-800 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <span className="font-bold text-sm text-slate-100 tracking-tight">AI Tools Workspace</span>
            </div>
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          <AiToolbar
            activeCategory={activeCategory}
            onCategoryChange={onSelectCategory}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            activeProviderId={activeProviderId}
            onProviderChange={onProviderChange}
            activeModelId={activeModelId}
            onModelChange={onModelChange}
            providers={providers.length > 0 ? providers : [
              { id: 'gemini', name: 'Google Gemini', description: '', iconName: 'Sparkles', badge: 'Recommended', isAvailable: true, defaultModel: 'gemini-2.5-flash', models: [] },
              { id: 'openai', name: 'OpenAI GPT', description: '', iconName: 'Cpu', badge: 'Popular', isAvailable: true, defaultModel: 'gpt-4o', models: [] },
              { id: 'anthropic', name: 'Anthropic Claude', description: '', iconName: 'Brain', badge: 'Creative', isAvailable: true, defaultModel: 'claude-3-5-sonnet', models: [] },
              { id: 'ollama', name: 'Local Ollama', description: '', iconName: 'Server', badge: 'Private', isAvailable: true, defaultModel: 'deepseek-r1', models: [] },
            ]}
            models={models}
            totalToolsCount={6}
          />

          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
};

export default AiLayout;
