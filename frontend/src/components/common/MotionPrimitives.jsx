import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle } from 'lucide-react';

export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

export function BrandMark({ className = 'w-9 h-9' }) {
  return (
    <div className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#0b1224] to-[#130f2b] border border-cyan-400/35 shadow-md shadow-cyan-500/15 overflow-hidden ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/25 via-transparent to-violet-500/30" />
      <svg viewBox="0 0 24 24" fill="none" className="w-[62%] h-[62%] relative z-10" aria-hidden="true">
        <path
          d="M12 2.8L20 7.4V16.6L12 21.2L4 16.6V7.4L12 2.8Z"
          fill="currentColor"
          fillOpacity="0.12"
          stroke="currentColor"
          strokeWidth="1.35"
          className="text-cyan-400/60"
        />
        <path
          d="M9 9.2L6.2 12L9 14.8"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-cyan-300"
        />
        <path
          d="M15 9.2L17.8 12L15 14.8"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-white"
        />
        <circle cx="12" cy="12" r="1.5" className="fill-violet-400" />
      </svg>
    </div>
  );
}

export function PageShell({ children, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SpotlightCard({
  children,
  className = '',
  hoverLift = true,
  spotlightColor = 'rgba(34, 211, 238, 0.12)',
  ...props
}) {
  const cardRef = useRef(null);
  const [coords, setCoords] = useState({ x: -200, y: -200, active: false });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords((prev) => ({ ...prev, active: false }))}
      whileHover={hoverLift ? { y: -3 } : undefined}
      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
      className={`relative overflow-hidden surface-card transition-colors duration-200 hover:border-brand-500/40 dark:hover:border-brand-400/35 ${className}`}
      {...props}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 65%)`,
        }}
      />
      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </motion.div>
  );
}

export function StaggerGrid({ children, className = '', delay = 0 }) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.055,
            delayChildren: delay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.38, ease: EASE_OUT_EXPO },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({ value, suffix = '' }) {
  const numeric = typeof value === 'number' ? value : parseFloat(value);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (Number.isNaN(numeric)) return;
    let rafId;
    const duration = 850;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(numeric * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numeric]);

  if (value === null || value === undefined || Number.isNaN(numeric)) {
    return <span>—</span>;
  }

  const formatted = display >= 1000 ? `${(display / 1000).toFixed(1)}k` : String(display);
  return (
    <span>
      {formatted}
      {suffix}
    </span>
  );
}

export function ModalShell({ open, onClose, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/75 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', damping: 26, stiffness: 340 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidth} surface-elevated rounded-2xl shadow-2xl overflow-hidden`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  description = 'Are you sure you want to continue?',
  confirmText = 'Confirm',
  danger = true,
}) {
  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-sm">
      <div className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${danger ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-brand-500/10 text-brand-500 border border-brand-500/20'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{description}</p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm?.();
              onClose?.();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition-all ${
              danger ? 'bg-rose-600 hover:bg-rose-500' : 'bg-brand-600 hover:bg-brand-500'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
      className="text-center py-20 px-6 rounded-2xl surface-card space-y-4"
    >
      {Icon && (
        <div className="w-13 h-13 p-3 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/15 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto shadow-inner">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <div className="space-y-1.5">
        <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white">{title}</h3>
        {description && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">{description}</p>
        )}
      </div>
      {action && <div className="pt-2">{action}</div>}
    </motion.div>
  );
}
