import React from 'react';

export function ProjectSkeleton() {
  return (
    <div className="surface-card rounded-2xl overflow-hidden">
      <div className="aspect-video shimmer-block w-full" />
      <div className="p-5 space-y-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-full shimmer-block" />
          <div className="h-3.5 shimmer-block rounded-md w-24" />
          <div className="ml-auto h-4 shimmer-block rounded-full w-16" />
        </div>
        <div className="h-5 shimmer-block rounded-md w-3/4" />
        <div className="space-y-1.5">
          <div className="h-3 shimmer-block rounded w-full" />
          <div className="h-3 shimmer-block rounded w-5/6" />
        </div>
        <div className="pt-3 border-t border-zinc-200/70 dark:border-white/[0.06] flex gap-2">
          <div className="h-5 shimmer-block rounded-md w-14" />
          <div className="h-5 shimmer-block rounded-md w-16" />
          <div className="h-5 shimmer-block rounded-md w-12" />
        </div>
      </div>
    </div>
  );
}

export function DeveloperSkeleton() {
  return (
    <div className="surface-card rounded-2xl overflow-hidden">
      <div className="relative h-24 shimmer-block">
        <div className="w-16 h-16 rounded-2xl shimmer-block border-4 border-white dark:border-obsidian-900 absolute -bottom-7 left-5" />
      </div>
      <div className="pt-10 px-5 pb-5 space-y-3">
        <div className="h-5 shimmer-block rounded-md w-36" />
        <div className="h-3 shimmer-block rounded w-24" />
        <div className="space-y-1.5">
          <div className="h-3 shimmer-block rounded w-full" />
          <div className="h-3 shimmer-block rounded w-4/5" />
        </div>
        <div className="flex gap-1.5 pt-2">
          <div className="h-5 shimmer-block rounded-md w-14" />
          <div className="h-5 shimmer-block rounded-md w-16" />
          <div className="h-5 shimmer-block rounded-md w-12" />
        </div>
      </div>
    </div>
  );
}
