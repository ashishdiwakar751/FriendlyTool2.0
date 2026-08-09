import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileArchive, ScanText, Sparkles, Merge, Image, Languages, ArrowRight } from 'lucide-react';
import type { QuickActionsProps } from './dashboard.interface.js';

export const QuickActions: React.FC<QuickActionsProps> = ({ onSelectTool }) => {
  const navigate = useNavigate();

  const actions = [
    {
      id: 'compress-pdf',
      label: 'Compress PDF',
      description: 'Shrink file size instantly',
      icon: FileArchive,
      color: 'from-blue-500/20 to-indigo-500/20 border-blue-500/30 text-blue-400',
      route: '/pdf',
    },
    {
      id: 'ai-ocr',
      label: 'AI OCR Extraction',
      description: 'Convert scan to editable text',
      icon: ScanText,
      color: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-400',
      route: '/ai',
    },
    {
      id: 'ai-summary',
      label: 'AI Summarizer',
      description: 'Get key insights from documents',
      icon: Sparkles,
      color: 'from-purple-500/20 to-pink-500/20 border-purple-500/30 text-purple-400',
      route: '/ai',
    },
    {
      id: 'merge-pdf',
      label: 'Merge PDF Files',
      description: 'Combine multiple PDFs into one',
      icon: Merge,
      color: 'from-indigo-500/20 to-violet-500/20 border-indigo-500/30 text-indigo-400',
      route: '/pdf',
    },
    {
      id: 'convert-image',
      label: 'Convert Images',
      description: 'Format JPG, PNG, WebP, SVG',
      icon: Image,
      color: 'from-amber-500/20 to-orange-500/20 border-amber-500/30 text-amber-400',
      route: '/image',
    },
    {
      id: 'translate-ai',
      label: 'Translate AI',
      description: 'Multi-lingual document translation',
      icon: Languages,
      color: 'from-cyan-500/20 to-blue-500/20 border-cyan-500/30 text-cyan-400',
      route: '/ai',
    },
  ];

  const handleClick = (route: string) => {
    if (onSelectTool) {
      onSelectTool(route);
    } else {
      navigate(route);
    }
  };

  return (
    <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Quick Actions</h2>
          <p className="text-xs text-slate-400 mt-0.5">Launch your most used document tools instantly</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {actions.map((action, index) => {
          const IconComp = action.icon;
          return (
            <motion.button
              key={action.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2, delay: index * 0.05 }}
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleClick(action.route)}
              className="flex flex-col items-start p-4 rounded-xl bg-slate-950/50 border border-slate-800 hover:border-slate-700 text-left group transition-all duration-200"
            >
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br ${action.color} border mb-3 group-hover:scale-110 transition-transform`}
              >
                <IconComp className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors flex items-center justify-between w-full">
                {action.label}
                <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-indigo-400" />
              </span>
              <span className="text-xs text-slate-400 mt-1 line-clamp-1">{action.description}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

export default QuickActions;
