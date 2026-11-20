'use client';

import { setToastAdd } from '@/lib/api';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { motion } from 'framer-motion';

export type ToastVariant = 'success' | 'error' | 'default';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastProviderProps {
  children: React.ReactNode;
}

const variants: Record<ToastVariant, string> = {
  success: 'text-emerald-400',
  error: 'text-red-400',
  default: 'text-text',
};

export const ToastContext = React.createContext<{
  toasts: ToastItem[];
  add: (toast: Omit<ToastItem, 'id'>) => void;
  remove: (id: string) => void;
} | null>(null);

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  React.useEffect(() => {
    setToastAdd((title, opts) => {
      const id = Math.random().toString(36).slice(2);
      const variant: ToastVariant = (opts?.variant ?? 'default') as ToastVariant;
      const item: ToastItem = { id, title, description: opts?.description, variant };
      setToasts((prev) => [...prev, item]);
      if (item.variant !== 'default') {
        setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
      }
      return id;
    });
  }, []);

  const add = (toast: Omit<ToastItem, 'id'>) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...toast, id }]);
    if (toast.variant !== 'default') {
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
    }
  };

  const remove = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toasts, add, remove }}>
      {children}
      <motion.div
        initial={{}}
        className="pointer-events-none fixed right-6 top-6 z-50 flex flex-col gap-3"
      >
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ x: 120, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 120, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            onClick={() => remove(toast.id)}
            className={cn(
              'glass rounded-card shadow-card pointer-events-auto flex min-w-[320px] items-start gap-3 border p-4',
              toast.variant === 'error'
                ? 'border-red-500/30'
                : toast.variant === 'success'
                  ? 'border-emerald-500/30'
                  : '',
            )}
          >
            <div className={cn('mt-0.5 shrink-0', variants[toast.variant])}>
              {toast.variant === 'success' ? (
                <CheckCircle size={20} strokeWidth={2.5} />
              ) : toast.variant === 'error' ? (
                <AlertCircle size={20} strokeWidth={2.5} />
              ) : (
                <Bell size={20} strokeWidth={2.5} />
              )}
            </div>
            <div className="flex-1">
              <h4 className="text-text text-sm font-semibold">{toast.title}</h4>
              {toast.description && (
                <p className="text-muted mt-0.5 text-xs">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => remove(toast.id)}
              className="text-muted rounded p-1 opacity-60 hover:text-white"
              aria-label="Dismiss"
            >
              <X size={16} strokeWidth={2.5} />
            </button>
          </motion.div>
        ))}
      </motion.div>
    </ToastContext.Provider>
  );
}

function CheckCircle({ size = 20, strokeWidth = 2.5, ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function AlertCircle({ size = 20, strokeWidth = 2.5, ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function Bell({ size = 20, strokeWidth = 2.5, ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function X({ size = 20, strokeWidth = 2.5, ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      <path d="m18 6 6 12" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

type IconProps = { size?: number; strokeWidth?: number } & React.SVGProps<SVGSVGElement>;

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    return { toasts: [], add: () => {}, remove: () => {} };
  }
  return ctx;
}
