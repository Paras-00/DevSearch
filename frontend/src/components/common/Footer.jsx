import React from 'react';
import { Terminal, Github, Twitter, Linkedin, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-900 py-12 mt-20 text-slate-500 dark:text-slate-400 text-sm transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-brand-600/20 text-brand-500 dark:text-brand-400 flex items-center justify-center border border-brand-500/30">
              <Terminal className="w-4 h-4" />
            </div>
            <span className="font-semibold text-slate-900 dark:text-slate-200">DevSearch 2.0</span>
            <span className="text-xs text-slate-500">
              &copy; {new Date().getFullYear()} Modern Developer Networking & Collaboration.
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs text-slate-500">
            <a href="/api/docs/" target="_blank" rel="noreferrer" className="hover:text-slate-900 dark:hover:text-slate-300 transition-colors">
              Swagger OpenAPI Docs
            </a>
            <a href="/api/redoc/" target="_blank" rel="noreferrer" className="hover:text-slate-900 dark:hover:text-slate-300 transition-colors">
              ReDoc API
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
