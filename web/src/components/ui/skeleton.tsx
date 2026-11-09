'use client';

import { cn } from '@/lib/utils';
import * as React from 'react';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
  radius?: string;
}

export function Skeleton({
  className,
  width = '100%',
  height = '1em',
  radius = '4px',
  ...props
}: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulseSoft rounded-xs overflow-hidden bg-white/5', className)}
      style={{ width, height, borderRadius: radius }}
      {...props}
    />
  );
}

interface SkeletonTextProps extends React.HTMLAttributes<HTMLDivElement> {
  lines?: number;
}

export function SkeletonText({ className, lines = 3, ...props }: SkeletonTextProps) {
  return (
    <div className={cn('space-y-3', className)} {...props}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '60%' : '100%'} height="1em" />
      ))}
    </div>
  );
}
