import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  MessageSquare,
  ScanText,
  Languages,
  FileText,
  FileCode,
  Bot,
  Star,
  ArrowRight,
  Zap,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import { aiService } from './ai.service.js';
import { ProviderSelector } from './ProviderSelector.js';
import { ModelSelector } from './ModelSelector.js';
import { ConversationPanel } from './ConversationPanel.js';
import { UploadArea } from './UploadArea.js';
import { ResultPanel } from './ResultPanel.js';
import { PromptEditor } from './PromptEditor.js';
import { ChatHistory } from './ChatHistory.js';
import { RecentAiJobs } from './RecentAiJobs.js';
import { FavoriteAiTools } from './FavoriteAiTools.js';
import { AiLayout } from './AiLayout.js';

import type {
  AiProviderId,
  AiProvider,
  AiModel,
  AiToolId,
  AiCategoryType,
  AiTool,
  AiConversation,
  AiChatMessage,
  AiProcessResult,
  RecentAiJob,
  PromptTemplate,
} from './ai.types.js';

export const AiHomePage: React.FC = () => {
  const { toolId } = useParams<{ toolId?: string }>();
  const navigate = useNavigate();

  const [providers, setProviders] = useState<AiProvider[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<AiProviderId>('gemini');
  const [models, setModels] = useState<AiModel[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('gemini-2.5-flash');

  const [tools, setTools] = useState<AiTool[]>([]);
  const [activeCategory, setActiveCategory] = useState<AiCategoryType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeToolId, setActiveToolId] = useState<AiToolId | null>(null);

  // Chat state
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [currentMessages, setCurrentMessages] = useState<AiChatMessage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Processing Task state
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [taskPrompt, setTaskPrompt] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [processResult, setProcessResult] = useState<AiProcessResult | null>(null);
  const [isProcessingTask, setIsProcessingTask] = useState(false);

  // Recent jobs & templates
  const [recentJobs, setRecentJobs] = useState<RecentAiJob[]>([]);
  const [templates, setTemplates] = useState<PromptTemplate[]>([]);

  useEffect(() => {
    loadInitialData();
  }, []);

  // Sync active tool based on URL param toolId
  useEffect(() => {
    if (tools.length > 0 && toolId) {
      const found = tools.find(
        (t) => t.id === toolId || t.route.endsWith(`/${toolId}`)
      );
      if (found) {
        handleSelectTool(found.id as AiToolId);
      }
    }
  }, [toolId, tools]);

  useEffect(() => {
    aiService.getModelsByProvider(selectedProviderId).then((mList) => {
      setModels(mList);
      if (mList.length > 0) {
        setSelectedModelId(mList[0].id);
      }
    });
  }, [selectedProviderId]);

  const loadInitialData = async () => {
    const provs = await aiService.getProviders();
    setProviders(provs);

    const tList = await aiService.getTools();
    setTools(tList);

    const convs = await aiService.getConversations();
    setConversations(convs);

    const jobs = await aiService.getRecentJobs();
    setRecentJobs(jobs);

    const tpls = await aiService.getPromptTemplates();
    setTemplates(tpls);
  };

  const handleToggleFavorite = async (toolId: string) => {
    await aiService.toggleFavoriteTool(toolId);
    const updatedTools = await aiService.getTools();
    setTools(updatedTools);
  };

  const handleSelectTool = async (toolId: AiToolId) => {
    setActiveToolId(toolId);
    setProcessResult(null);
    navigate(`/ai/${toolId}`);

    if (toolId === 'gemini-chat' || toolId === 'document-chat') {
      let convs = await aiService.getConversations();
      let targetConv = convs.find((c) => c.toolId === toolId);
      if (!targetConv) {
        targetConv = await aiService.createConversation(toolId, selectedProviderId, selectedModelId);
        convs = await aiService.getConversations();
      }
      setConversations(convs);
      setActiveConvId(targetConv.id);
      setCurrentMessages(targetConv.messages);
    }
  };

  const handleNewChat = async () => {
    const newConv = await aiService.createConversation(
      activeToolId || 'gemini-chat',
      selectedProviderId,
      selectedModelId,
      systemPrompt
    );
    const updated = await aiService.getConversations();
    setConversations(updated);
    setActiveConvId(newConv.id);
    setCurrentMessages(newConv.messages);
  };

  const handleSendMessage = async (content: string, attachments?: File[]) => {
    if (!activeConvId) return;

    setIsGenerating(true);
    const userMsg: AiChatMessage = {
      id: `temp_${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachments: attachments?.map((f) => f.name),
    };

    setCurrentMessages((prev) => [...prev, userMsg]);

    try {
      let streamedContent = '';
      await aiService.sendMessageStream(
        activeConvId,
        content,
        attachments,
        {
          providerId: selectedProviderId,
          modelId: selectedModelId,
          systemPrompt,
        },
        (chunk) => {
          streamedContent += chunk;
        }
      );

      const updatedConvs = await aiService.getConversations();
      setConversations(updatedConvs);
      const active = updatedConvs.find((c) => c.id === activeConvId);
      if (active) {
        setCurrentMessages(active.messages);
      }
      const jobs = await aiService.getRecentJobs();
      setRecentJobs(jobs);
    } catch {
      // Handle stream error gracefully
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRunTask = async () => {
    if (!activeToolId) return;
    setIsProcessingTask(true);
    try {
      const res = await aiService.processSingleTask(
        activeToolId,
        taskPrompt,
        uploadedFiles,
        {
          providerId: selectedProviderId,
          modelId: selectedModelId,
          systemPrompt,
        }
      );
      setProcessResult(res);
      const jobs = await aiService.getRecentJobs();
      setRecentJobs(jobs);
    } finally {
      setIsProcessingTask(false);
    }
  };

  const activeTool = tools.find((t) => t.id === activeToolId);
  const favoriteTools = tools.filter((t) => t.isFavorite);
  const activeConversation = conversations.find((c) => c.id === activeConvId) || null;

  const filteredTools = tools.filter((tool) => {
    const matchesCategory = activeCategory === 'all' || tool.category === activeCategory;
    const matchesSearch =
      !searchQuery ||
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <AiLayout
      activeCategory={activeCategory}
      onSelectCategory={setActiveCategory}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      activeProviderId={selectedProviderId}
      onProviderChange={setSelectedProviderId}
      activeModelId={selectedModelId}
      onModelChange={setSelectedModelId}
    >
      <div className="space-y-6">
        {/* Hero Banner */}
        {!activeToolId && (
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-slate-800 p-6 sm:p-8 shadow-2xl">
            <div className="relative z-10 max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-medium">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
                <span>Multi-Engine Orchestration Suite</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                Powerful Enterprise <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-amber-300">AI Processing Suite</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Stream chat conversations, extract OCR text, translate documents, and summarize content using Google Gemini, OpenAI, Anthropic, or Local Ollama models.
              </p>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-800/80">
              <ProviderSelector
                providers={providers}
                selectedProviderId={selectedProviderId}
                onSelectProvider={setSelectedProviderId}
              />
            </div>
          </div>
        )}

        {/* Main Tool Grid / View Area */}
        {!activeToolId ? (
          <div className="space-y-6">
            {/* Tools Grid */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
                  Select an AI Tool
                </h3>
                <span className="text-xs text-slate-400">{filteredTools.length} utilities active</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTools.map((tool) => (
                  <div
                    key={tool.id}
                    onClick={() => handleSelectTool(tool.id as AiToolId)}
                    className="group p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/60 hover:bg-slate-850 transition-all cursor-pointer flex flex-col justify-between space-y-4 shadow-lg hover:shadow-indigo-500/10"
                  >
                    <div className="flex items-start justify-between">
                      <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/50 group-hover:scale-105 transition-transform">
                        {tool.id === 'gemini-chat' && <Sparkles className="w-6 h-6 text-amber-400" />}
                        {tool.id === 'ocr-pipeline' && <ScanText className="w-6 h-6 text-emerald-400" />}
                        {tool.id === 'translation' && <Languages className="w-6 h-6 text-blue-400" />}
                        {tool.id === 'summarization' && <FileText className="w-6 h-6 text-purple-400" />}
                        {tool.id === 'document-chat' && <FileCode className="w-6 h-6 text-indigo-400" />}
                        {tool.id === 'ai-assistant' && <Bot className="w-6 h-6 text-rose-400" />}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {tool.badge && (
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30">
                            {tool.badge}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(tool.id);
                          }}
                          className={`p-1.5 rounded-lg transition-colors ${
                            tool.isFavorite ? 'text-amber-400 fill-amber-400' : 'text-slate-500 hover:text-amber-400'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${tool.isFavorite ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-slate-100 group-hover:text-indigo-300 transition-colors">
                        {tool.name}
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {tool.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs text-slate-500">
                      <span>{tool.usageCount.toLocaleString()} executions</span>
                      <span className="flex items-center gap-1 text-indigo-400 group-hover:translate-x-1 transition-transform font-medium">
                        Open Tool <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Favorites & Recent Jobs Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <FavoriteAiTools
                tools={favoriteTools}
                onSelectTool={(t) => handleSelectTool(t.id as AiToolId)}
                onToggleFavorite={handleToggleFavorite}
              />
              <RecentAiJobs jobs={recentJobs} />
            </div>
          </div>
        ) : (
          /* Active Tool Processing / Chat Interface */
          <div className="space-y-4">
            {/* Active Tool Header */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveToolId(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  ← Back to Tools
                </button>
                <div>
                  <h2 className="text-base font-bold text-slate-100">{activeTool?.name}</h2>
                  <p className="text-xs text-slate-400">{activeTool?.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ModelSelector
                  models={models}
                  selectedModelId={selectedModelId}
                  onSelectModel={setSelectedModelId}
                  compact
                />
              </div>
            </div>

            {/* Interactive view based on tool type */}
            {activeToolId === 'gemini-chat' || activeToolId === 'document-chat' ? (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[650px]">
                <div className="lg:col-span-1 h-full">
                  <ChatHistory
                    conversations={conversations.filter((c) => c.toolId === activeToolId)}
                    activeConversationId={activeConvId || undefined}
                    onSelectConversation={(id) => {
                      setActiveConvId(id);
                      const conv = conversations.find((c) => c.id === id);
                      if (conv) setCurrentMessages(conv.messages);
                    }}
                    onDeleteConversation={async (id) => {
                      await aiService.deleteConversation(id);
                      const convs = await aiService.getConversations();
                      setConversations(convs);
                      if (activeConvId === id) setActiveConvId(null);
                    }}
                    onNewChat={handleNewChat}
                  />
                </div>

                <div className="lg:col-span-3 h-full">
                  <ConversationPanel
                    conversation={activeConversation}
                    messages={currentMessages}
                    isGenerating={isGenerating}
                    onSendMessage={handleSendMessage}
                    providerId={selectedProviderId}
                    modelId={selectedModelId}
                    systemPrompt={systemPrompt}
                    onSystemPromptChange={setSystemPrompt}
                    acceptedFormats={activeTool?.acceptedFormats}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column: Upload & Config */}
                <div className="space-y-4">
                  <UploadArea
                    onFilesSelected={setUploadedFiles}
                    acceptedFormats={activeTool?.acceptedFormats}
                    title={`Upload files for ${activeTool?.name}`}
                  />

                  <PromptEditor
                    prompt={taskPrompt}
                    onChange={setTaskPrompt}
                    systemPrompt={systemPrompt}
                    onSystemPromptChange={setSystemPrompt}
                    templates={templates}
                  />

                  <button
                    type="button"
                    onClick={handleRunTask}
                    disabled={isProcessingTask}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    {isProcessingTask ? 'Executing AI Task...' : `Execute ${activeTool?.name}`}
                  </button>
                </div>

                {/* Right Column: Result Panel */}
                <div>
                  <ResultPanel
                    result={processResult}
                    isLoading={isProcessingTask}
                    onCopy={(text) => navigator.clipboard.writeText(text)}
                    onExport={(text, fmt) => aiService.downloadResponse(text, 'ai_result', fmt)}
                    onReset={() => setProcessResult(null)}
                    title={`${activeTool?.name} Output`}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AiLayout>
  );
};

export default AiHomePage;

