import React from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, Sliders, Cpu, Download } from 'lucide-react';
import type { HowItWorksSectionProps } from './landing.interface.js';

export const HowItWorksSection: React.FC<HowItWorksSectionProps> = ({ steps }) => {
  const getStepIcon = (iconName: string) => {
    switch (iconName) {
      case 'UploadCloud':
        return <UploadCloud className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />;
      case 'Sliders':
        return <Sliders className="w-6 h-6 text-purple-600 dark:text-purple-400" />;
      case 'Cpu':
        return <Cpu className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />;
      case 'Download':
        return <Download className="w-6 h-6 text-amber-600 dark:text-amber-400" />;
      default:
        return <UploadCloud className="w-6 h-6 text-indigo-600" />;
    }
  };

  return (
    <section id="how-it-works" className="py-24 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider">
            Simple 4-Step Process
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            How FriendlyTool Operates
          </h2>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
            From raw document to AI-processed output in less than a second.
          </p>
        </div>

        {/* Workflow Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {steps.map((step, idx) => (
            <motion.div
              key={step.stepNumber}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="relative rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 p-6 flex flex-col justify-between hover:shadow-lg transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm">
                    {getStepIcon(step.iconName)}
                  </div>
                  <span className="text-2xl font-black text-indigo-200 dark:text-indigo-900/80">
                    0{step.stepNumber}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.description}
                </p>
              </div>

              {idx < steps.length - 1 && (
                <div className="hidden lg:block absolute -right-4 top-1/2 -translate-y-1/2 z-10">
                  <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-sm shadow-sm">
                    →
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
