import React from 'react';

export function ProjectSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden animate-pulse">
      <div className="h-48 bg-slate-200 dark:bg-slate-800/80 w-full" />
      <div className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-24" />
        </div>
        <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
        <div className="h-3 bg-slate-200/70 dark:bg-slate-800/70 rounded w-full" />
        <div className="h-3 bg-slate-200/70 dark:bg-slate-800/70 rounded w-5/6" />
        <div className="pt-3 flex gap-2">
          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-14" />
          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-14" />
          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-14" />
        </div>
      </div>
    </div>
  );
}

export function DeveloperSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden animate-pulse">
      <div className="relative h-24 bg-slate-200 dark:bg-slate-800/80">
        <div className="w-16 h-16 rounded-2xl bg-slate-300 dark:bg-slate-700 border-4 border-white dark:border-slate-900 absolute -bottom-7 left-5" />
      </div>
      <div className="pt-10 px-5 pb-5 space-y-3">
        <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-36" />
        <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-24" />
        <div className="h-3 bg-slate-200/70 dark:bg-slate-800/70 rounded w-full" />
        <div className="h-3 bg-slate-200/70 dark:bg-slate-800/70 rounded w-4/5" />
        <div className="flex gap-1.5 pt-2">
          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-14" />
          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-16" />
          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-12" />
        </div>
      </div>
    </div>
  );
}
