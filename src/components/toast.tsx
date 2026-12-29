'use client';

import { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { EASE_OUT } from '@/components/motion';

type ToastItem = {
  id: number;
  msg: string;
  ok: boolean;
};

const Ctx = createContext<(m: string, ok?: boolean) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback(
    (msg: string, ok = true) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t.slice(-3), { id, msg, ok }]);
      setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );

  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 top-20 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              role={t.ok ? 'status' : 'alert'}
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 16, scale: 0.98 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm shadow-lg ${
                t.ok
                  ? 'border-brand-200 bg-white text-slate-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              {t.ok ? (
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand-600" />
              ) : (
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
              )}
              <span className="min-w-0 flex-1 leading-snug">{t.msg}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded-lg p-0.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}