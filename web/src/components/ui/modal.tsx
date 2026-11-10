'use client';

import { cn } from '@/lib/utils';
import * as React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }: ModalProps) {
  const widthClasses = {
    sm: 'w-full max-w-sm',
    md: 'w-full max-w-lg',
    lg: 'w-full max-w-2xl',
  };

  React.useEffect(() => {
    if (!open) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={cn(
          'glass rounded-card shadow-card text-text relative flex max-h-[90vh] w-full flex-col border',
          widthClasses[size],
        )}
      >
        <button
          onClick={onClose}
          className="text-muted absolute right-4 top-4 z-10 rounded-full p-1.5 transition-colors hover:text-white"
          aria-label="Close"
        >
          <X size={20} strokeWidth={2.5} />
        </button>
        {(title || description) && (
          <div className="border-b border-white/10 p-6 pb-4">
            {title && <h2 className="text-lg font-semibold">{title}</h2>}
            {description && <p className="text-muted mt-1 text-sm">{description}</p>}
          </div>
        )}
        <div className="overflow-y-auto p-6 pt-4">{children}</div>
        {footer && (
          <div className="border-t border-white/10 p-6 pt-4">
            {footer}
          </div>
        )}
      </motion.div>
    </div>
  );
}