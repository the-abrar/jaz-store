'use client';

import { cn } from '@/lib/utils';
import type { SafeHtmlProps } from '@/lib/utils';
import * as React from 'react';
import { motion } from 'framer-motion';

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

export const slideUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 12 },
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

export const springModal = {
  hidden: { opacity: 0, scale: 0.92, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 30 },
  },
  exit: {
    opacity: 0,
    scale: 0.92,
    y: 20,
    transition: { duration: 0.2 },
  },
};

export const pageTransition = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

type ListItemProps = SafeHtmlProps<HTMLDivElement> & {
  index: number;
  children: React.ReactNode;
};

export function StaggeredItem({ index, children, className, ...props }: ListItemProps) {
  return (
    <motion.div
      className={cn(className)}
      variants={slideUp}
      initial="hidden"
      animate="visible"
      transition={{ delay: index * 0.08, duration: 0.5 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
