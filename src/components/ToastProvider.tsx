import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BrandLogo } from './BrandLogo';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastInput {
  type: ToastType;
  title: string;
  message?: string;
  trackingId?: string;
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: string;
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

interface ToastProviderProps {
  dir: 'rtl' | 'ltr';
  children: React.ReactNode;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({ dir, children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const prefersReduced = useReducedMotion();

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (input: ToastInput) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = input.durationMs ?? 4800;

      setToasts((prev) => {
        const next = [{ ...input, id }, ...prev];
        return next.slice(0, 4);
      });

      if (duration > 0) {
        const timer = window.setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const positionClass =
    dir === 'rtl'
      ? 'left-3 right-3 sm:right-auto sm:left-6'
      : 'left-3 right-3 sm:left-auto sm:right-6';

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      <div
        dir={dir}
        aria-live="polite"
        aria-atomic="false"
        className={`fixed top-16 sm:top-20 ${positionClass} z-[70] pointer-events-none flex flex-col gap-2.5 sm:w-full sm:max-w-sm`}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {toasts.map((toast) => {
            const isSuccess = toast.type === 'success';
            const isError = toast.type === 'error';

            const cardClass = isSuccess
              ? 'bg-[#141414]/95 text-white border border-[#C0F11C]/65 shadow-[0_18px_40px_-14px_rgba(20,20,20,0.45)]'
              : isError
              ? 'bg-white/95 dark:bg-[#1b1b1b]/95 text-[#141414] dark:text-white border border-red-300 dark:border-red-500/45 shadow-[0_18px_40px_-14px_rgba(185,28,28,0.22)]'
              : 'bg-white/92 dark:bg-[#1b1b1b]/95 text-[#141414] dark:text-white border border-[#141414]/15 dark:border-[#C0F11C]/35 shadow-[0_18px_40px_-14px_rgba(20,20,20,0.18)]';

            return (
              <motion.div
                key={toast.id}
                layout={!prefersReduced}
                initial={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, y: -16, scale: 0.96 }
                }
                animate={
                  prefersReduced
                    ? { opacity: 1 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                exit={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, y: -12, scale: 0.96 }
                }
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                role={isError ? 'alert' : 'status'}
                className={`pointer-events-auto backdrop-blur-xl rounded-2xl p-3.5 sm:p-4 flex items-start gap-3 ${cardClass}`}
              >
                <div className="shrink-0 mt-0.5">
                  {isSuccess ? (
                    <div className="w-8 h-8 rounded-xl bg-[#C0F11C] text-[#141414] flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  ) : isError ? (
                    <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 flex items-center justify-center">
                      <AlertCircle className="w-4 h-4" />
                    </div>
                  ) : (
                    <BrandLogo size="sm" variant="dark" className="!w-8 !h-8" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5">
                    {!isSuccess && !isError && (
                      <Info className="w-3.5 h-3.5 text-[#141414]/60 dark:text-[#C0F11C] shrink-0" />
                    )}
                    <p
                      className={`font-bold text-xs sm:text-sm leading-snug ${
                        isSuccess
                          ? 'text-[#C0F11C]'
                          : isError
                          ? 'text-red-700 dark:text-red-300'
                          : 'text-[#141414] dark:text-[#C0F11C]'
                      }`}
                    >
                      {toast.title}
                    </p>
                  </div>

                  {toast.message && (
                    <p
                      className={`text-xs leading-relaxed ${
                        isSuccess
                          ? 'text-white/85'
                          : 'text-[#141414]/75 dark:text-white/80'
                      }`}
                    >
                      {toast.message}
                    </p>
                  )}

                  {toast.trackingId && (
                    <div
                      dir="ltr"
                      className={`inline-block font-mono font-bold text-xs tabular-nums px-2 py-0.5 rounded-lg ${
                        isSuccess
                          ? 'bg-white/10 text-[#C0F11C]'
                          : 'bg-[#141414]/5 dark:bg-white/10 text-[#141414] dark:text-[#C0F11C]'
                      }`}
                    >
                      {toast.trackingId}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className={`min-h-[36px] min-w-[36px] -mr-1 -mt-1 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isSuccess
                      ? 'text-white/65 hover:text-white hover:bg-white/10'
                      : 'text-[#141414]/50 dark:text-white/60 hover:text-[#141414] dark:hover:text-white hover:bg-[#141414]/5 dark:hover:bg-white/10'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};
