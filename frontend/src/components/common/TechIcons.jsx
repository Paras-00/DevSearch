import React from 'react';

/**
 * Polished duotone SVG icon library with layered translucent fills,
 * crisp vector strokes, and precision tech accents.
 */

export function IconBadge({
  children,
  tone = 'cyan',
  size = 'md',
  className = '',
}) {
  const tones = {
    cyan: 'from-cyan-500/20 via-sky-500/10 to-transparent border-cyan-500/30 text-cyan-600 dark:text-cyan-400 shadow-cyan-500/10',
    violet: 'from-violet-500/20 via-fuchsia-500/10 to-transparent border-violet-500/30 text-violet-600 dark:text-violet-400 shadow-violet-500/10',
    emerald: 'from-emerald-500/20 via-teal-500/10 to-transparent border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-emerald-500/10',
    amber: 'from-amber-500/20 via-orange-500/10 to-transparent border-amber-500/30 text-amber-600 dark:text-amber-400 shadow-amber-500/10',
    rose: 'from-rose-500/20 via-pink-500/10 to-transparent border-rose-500/30 text-rose-600 dark:text-rose-400 shadow-rose-500/10',
  };

  const sizes = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-10 h-10 rounded-xl',
    lg: 'w-12 h-12 rounded-2xl',
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center bg-gradient-to-br border shadow-inner flex-shrink-0 overflow-hidden ${tones[tone] || tones.cyan} ${sizes[size] || sizes.md} ${className}`}
      style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)' }}
    >
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
}

export function IconProjects({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" fill="currentColor" fillOpacity="0.16" />
      <path d="M3 8.5H21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="6.2" cy="6.3" r="0.9" fill="currentColor" />
      <circle cx="9" cy="6.3" r="0.9" fill="currentColor" />
      <rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.75" />
      <path d="M9.5 12L7.2 14.2L9.5 16.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 12L16.8 14.2L14.5 16.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.7 11.4L11.3 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconDevelopers({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="9.5" cy="8" r="3.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M3.5 19.2C3.5 15.9 6.2 13.8 9.5 13.8C12.8 13.8 15.5 15.9 15.5 19.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="16.8" cy="9.2" r="2.3" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16.5 14C18.9 14.3 20.6 15.9 20.8 18.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="19.5" cy="5" r="1.3" fill="currentColor" />
    </svg>
  );
}

export function IconFeed({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.75" />
      <path d="M8 16C8 12.1 11.1 9 15 9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M8 16C8 14.1 9.6 12.5 11.5 12.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="8.2" cy="15.8" r="1.4" fill="currentColor" />
      <circle cx="16.5" cy="7.5" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function IconCollab({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="6.5" cy="6" r="2.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="6.5" cy="18" r="2.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="17.5" cy="12" r="2.7" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.75" />
      <path d="M6.5 8.5V15.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M9 6.5C12.5 6.5 12.5 12 14.8 12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M9 17.5C12.5 17.5 12.5 12 14.8 12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function IconTelemetry({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.75" />
      <path d="M6.5 14.5L9.8 11.2L12.6 13.5L17.5 8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17.5" cy="8.5" r="1.4" fill="currentColor" />
      <path d="M7 17.2H17" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.5" />
    </svg>
  );
}

export function IconMessages({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 6.5C4 5.1 5.1 4 6.5 4H17.5C18.9 4 20 5.1 20 6.5V14.5C20 15.9 18.9 17 17.5 17H9L5 20.2V17H6.5C5.1 17 4 15.9 4 14.5V6.5Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M8 9.2H16M8 12.4H13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function IconBellTech({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.5C8.7 3.5 6.5 6 6.5 9.2V13.2L4.8 15.8C4.4 16.4 4.8 17.2 5.6 17.2H18.4C19.2 17.2 19.6 16.4 19.2 15.8L17.5 13.2V9.2C17.5 6 15.3 3.5 12 3.5Z"
        fill="currentColor"
        fillOpacity="0.17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M9.8 18.2C10.2 19.5 11 20.2 12 20.2C13 20.2 13.8 19.5 14.2 18.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="17.5" cy="5.5" r="1.8" fill="currentColor" />
    </svg>
  );
}

export function IconSearchTech({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.8" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16L20.5 20.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M8.5 10.8H13.1M10.8 8.5V13.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.7" />
    </svg>
  );
}

export function IconGithubTech({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M9.5 18.5V16.2C7.4 16.7 6.9 15.1 6.9 15.1C6.5 14.2 6 14 6 14C5.2 13.5 6.1 13.5 6.1 13.5C6.9 13.6 7.4 14.4 7.4 14.4C8.1 15.7 9.3 15.3 9.7 15.1C9.8 14.6 10 14.2 10.2 14C8.5 13.8 6.8 13.1 6.8 10.3C6.8 9.5 7.1 8.8 7.5 8.3C7.4 8.1 7.2 7.3 7.6 6.3C7.6 6.3 8.2 6.1 9.6 7C10.2 6.8 10.9 6.7 11.5 6.7C12.1 6.7 12.8 6.8 13.4 7C14.8 6.1 15.4 6.3 15.4 6.3C15.8 7.3 15.6 8.1 15.5 8.3C15.9 8.8 16.2 9.5 16.2 10.3C16.2 13.1 14.5 13.8 12.8 14C13.1 14.3 13.4 14.8 13.4 15.7V18.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconBookmarkTech({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.5 4.5C6.5 3.7 7.2 3 8 3H16C16.8 3 17.5 3.7 17.5 4.5V20.5L12 16.8L6.5 20.5V4.5Z"
        fill="currentColor"
        fillOpacity="0.17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M9.5 8.5H14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconTerminalTech({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="15" rx="3" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.75" />
      <path d="M7.5 9.5L10.8 12L7.5 14.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.5 14.5H16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconShieldTech({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3L4.5 6.2V11.8C4.5 16.4 7.7 20.2 12 21.5C16.3 20.2 19.5 16.4 19.5 11.8V6.2L12 3Z"
        fill="currentColor"
        fillOpacity="0.17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M9 12.2L11 14.2L15.2 9.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconSparkTech({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5L14.4 9.6L21.5 12L14.4 14.4L12 21.5L9.6 14.4L2.5 12L9.6 9.6L12 2.5Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="18.5" cy="5.5" r="1.2" fill="currentColor" />
    </svg>
  );
}
