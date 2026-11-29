import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
  }, [removeToast]);

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error', 5500),
    info: (msg) => addToast(msg, 'info'),
    addToast,
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence mode="popLayout">
          {toasts.map((t) => {
            const styles = {
              success: 'bg-white/95 dark:bg-obsidian-900/95 border-emerald-500/35 text-zinc-900 dark:text-emerald-100',
              error: 'bg-white/95 dark:bg-obsidian-900/95 border-rose-500/35 text-zinc-900 dark:text-rose-100',
              info: 'bg-white/95 dark:bg-obsidian-900/95 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-zinc-100',
            }[t.type] || 'bg-white/95 dark:bg-obsidian-900/95 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-zinc-100';

            const Icon = {
              success: CheckCircle2,
              error: AlertCircle,
              info: Info,
            }[t.type] || Info;

            const iconColor = {
              success: 'text-emerald-500 dark:text-emerald-400',
              error: 'text-rose-500 dark:text-rose-400',
              info: 'text-brand-500 dark:text-brand-400',
            }[t.type] || 'text-brand-400';

            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 30, scale: 0.95 }}
                transition={{ type: 'spring', damping: 24, stiffness: 350 }}
                className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border shadow-2xl backdrop-blur-xl text-xs font-medium ${styles}`}
              >
                <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${iconColor}`} />
                <p className="flex-1 leading-relaxed">{t.message}</p>
                <button
                  onClick={() => removeToast(t.id)}
                  className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white transition-colors"
                  aria-label="Close notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
