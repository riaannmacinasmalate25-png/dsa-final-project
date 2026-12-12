import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ToastContext, type ToastOptions } from '../../../features/admin/inventory/toast/toastContext';

interface Toast extends ToastOptions {
  id: number;
  message: string;
}

/** How long a notice stays; long enough to press its action. */
const VISIBLE_MS = 6000;

const TONE: Record<NonNullable<ToastOptions['tone']>, string> = {
  success: 'bg-navy text-white',
  info: 'bg-navy text-white',
  error: 'bg-red-700 text-white',
};

/**
 * Mobile notice, full width above the bottom edge. Uses the same context as the desktop Inventory toasts, so
 * `useToast()` works unchanged: wrap a mobile screen in this provider and call `useToast()('Saved')`.
 */
export function MobileToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);

  const show = useCallback((message: string, options: ToastOptions = {}) => {
    setBusy(false);
    setToast({ id: nextId.current++, message, ...options });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast((current) => (current?.id === toast.id ? null : current)), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const runAction = async () => {
    if (!toast?.action) return;
    setBusy(true);
    try {
      await toast.action.onClick();
      setToast(null);
    } catch (err) {
      setToast({
        id: nextId.current++,
        message: err instanceof Error ? err.message : `Could not ${toast.action.label.toLowerCase()}`,
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] z-100 px-4"
      >
        {toast && (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 shadow-raised m-type-label ${TONE[toast.tone ?? 'success']}`}
          >
            <span className="min-w-0 flex-1">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction()}
                className="m-btn-compact cursor-pointer px-2 font-bold text-white underline underline-offset-4 hover:bg-white/15 disabled:opacity-60"
              >
                {busy ? '...' : toast.action.label}
              </button>
            )}
            <button type="button" aria-label="Dismiss" onClick={() => setToast(null)} className="m-btn-icon cursor-pointer text-lg leading-none text-white/80 hover:bg-white/15">
              ×
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
