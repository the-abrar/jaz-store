'use client';

import { cn } from '@/lib/utils';
import Image from 'next/image';

interface ProductImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
}

export function ProductImage({
  src,
  alt,
  width = 400,
  height = 400,
  className,
  priority = false,
}: ProductImageProps) {
  return (
    <div className={cn('relative overflow-hidden rounded-md bg-white/5', className)}>
      <div
        className={cn(
          'animate-pulseSoft absolute inset-0 z-0 bg-gradient-to-br from-white/10 via-white/5 to-transparent',
          priority ? 'opacity-0 transition-opacity duration-500' : '',
        )}
      />
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={cn(
          'block h-full w-full object-cover opacity-0 transition-opacity duration-500',
          priority ? 'opacity-100' : '',
        )}
        loading={priority ? 'eager' : 'lazy'}
        sizes="(max-width: 768px) 100vw, 50vw"
      />
    </div>
  );
}

interface GalleryImageProps extends ProductImageProps {
  current: string;
  onSelect: (src: string) => void;
  isActive: boolean;
}

export function GalleryImage({
  src,
  alt,
  current: _current,
  onSelect,
  isActive,
}: GalleryImageProps) {
  return (
    <button
      onClick={() => onSelect(src)}
      aria-label={`Select ${alt}`}
      className={cn(
        'relative overflow-hidden rounded-lg border p-1 transition-all duration-200',
        isActive ? 'ring-accent bg-white/5 ring-2 ring-offset-1' : 'hover:border-white/10',
      )}
    >
      <div className="animate-pulseSoft absolute inset-0 bg-white/5" />
      <Image
        src={src}
        alt={alt}
        width={120}
        height={120}
        className="block h-full w-full object-cover opacity-70 transition-opacity hover:opacity-100"
        loading="lazy"
        sizes="(max-width: 768px) 120px, 120px"
      />
    </button>
  );
}
