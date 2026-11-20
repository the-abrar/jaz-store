'use client';

import { imageUrl } from '@/lib/image-url';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
  sizes?: string;
  purpose?: 'card' | 'gallery';
}

export function ProductImage({
  src,
  alt,
  width = 400,
  height = 400,
  className,
  priority = false,
  sizes = '(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw',
  purpose = 'card',
}: ProductImageProps) {
  const webpSrc = imageUrl(src, purpose) || src;
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(priority);
  const [errored, setErrored] = useState(false);

  const handleLoad = () => {
    setLoaded(true);
  };

  const handleError = () => {
    setErrored(true);
    setLoaded(true);
  };

  useEffect(() => {
    const img = imgRef.current;
    if (!img || loaded) return;
    if (img.complete) {
      setLoaded(true);
    }
  }, [src, loaded]);

  if (errored) {
    return (
      <div className={cn('relative overflow-hidden rounded-md bg-white/5', className)}>
        <div className="flex h-full w-full items-center justify-center bg-white/5">
          <span className="text-muted text-sm">{alt || 'Image'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden rounded-md bg-white/5', className)}>
      {!loaded && (
        <div className="animate-pulseSoft absolute inset-0 z-0 bg-gradient-to-br from-white/10 via-white/5 to-transparent" />
      )}
      <Image
        ref={imgRef}
        src={webpSrc}
        alt={alt}
        width={width}
        height={height}
        className={cn(
          'block h-full w-full object-cover transition-opacity duration-500',
          loaded || priority ? 'opacity-100' : 'opacity-0',
        )}
        loading={priority ? 'eager' : 'lazy'}
        onLoad={handleLoad}
        onError={handleError}
        sizes={sizes}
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
