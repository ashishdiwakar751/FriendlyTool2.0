import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';
import type { CTASectionProps } from './landing.interface.js';

export const CTASection: React.FC<CTASectionProps> = ({ onPrimaryClick, onSecondaryClick }) => {
  return (
    <section className="py-20 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 overflow-hidden p-8 sm:p-14 md:p-20 text-white text-center shadow-2xl border border-indigo-800/50"
        >
          {/* Ambient Lighting Accents */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
              Get Started In Seconds
            </div>

            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Ready to Supercharge Your Document Workflow?
            </h2>

            <p className="text-base sm:text-xl text-indigo-100/90 font-normal leading-relaxed">
              Join over 100,000 users converting, editing, compressing, and analyzing files with AI precision today.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link
                to="/register"
                onClick={onPrimaryClick}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white text-indigo-950 font-bold text-base hover:bg-slate-100 transition-all duration-200 shadow-xl hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-5 h-5" />
              </Link>

              <Link
                to="/login"
                onClick={onSecondaryClick}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-indigo-800/60 hover:bg-indigo-800 border border-indigo-700 text-white font-bold text-base transition-all duration-200 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                <span>Existing User Login</span>
              </Link>
            </div>

            <div className="flex items-center justify-center gap-6 pt-4 text-xs text-indigo-200/80 font-medium">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>No Credit Card Required</span>
              </div>
              <span>•</span>
              <div>Instant Setup</div>
              <span>•</span>
              <div>Free Tier Available</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
