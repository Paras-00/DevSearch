import React from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from './MotionPrimitives';

export default function Footer() {
  return (
    <footer className="border-t border-zinc-200/80 dark:border-white/[0.06] bg-white/60 dark:bg-obsidian-950/60 backdrop-blur-md py-10 mt-20 text-zinc-500 dark:text-zinc-400 text-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <BrandMark className="w-7 h-7" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold text-sm text-zinc-900 dark:text-white">
                DevSearch 2.0
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">/</span>
              <span>&copy; {new Date().getFullYear()} Developer Studio & Collaboration Network</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link to="/projects" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Projects
            </Link>
            <Link to="/developers" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Developers
            </Link>
            <Link to="/collaborations" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
              Collab Hub
            </Link>
            <a
              href="/api/docs/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-brand-600 dark:hover:text-brand-400 font-mono transition-colors"
            >
              OpenAPI
            </a>
            <a
              href="/api/redoc/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-brand-600 dark:hover:text-brand-400 font-mono transition-colors"
            >
              ReDoc
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
