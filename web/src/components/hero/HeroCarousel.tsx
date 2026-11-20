'use client';

import { ProductImage } from '@/components/ui/image';
import { useCurrency } from '@/lib/contexts/currency-context';
import { convertPrice, formatPrice } from '@/lib/utils';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HeroSlide {
  id: string;
  name: string;
  slug: string;
  price: number | string;
  stock: number;
  images: Array<{ url: string }>;
  isFeatured?: boolean;
}

interface HeroCarouselProps {
  products: HeroSlide[];
}

export function HeroCarousel({ products }: HeroCarouselProps) {
  const { currency } = useCurrency();
  const slides = products.slice(0, 5);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pointerInside, setPointerInside] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    if (reducedMotion || paused || pointerInside || slides.length <= 1) return;
    clearTimer();
    timerRef.current = setTimeout(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 5000);
  }, [paused, pointerInside, reducedMotion, slides.length, clearTimer]);

  const goTo = useCallback(
    (next: number) => {
      setIndex(((next % slides.length) + slides.length) % slides.length);
      startTimer();
    },
    [slides.length, startTimer],
  );

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (reducedMotion || slides.length <= 1) {
      clearTimer();
      return undefined;
    }
    const handleFocus = () => setPaused(true);
    const handleBlur = () => setPaused(false);
    const handleVisibilityChange = () => {
      if (document.hidden) setPaused(true);
      else setPaused(false);
    };
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    startTimer();
    return () => {
      clearTimer();
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [reducedMotion, slides.length, startTimer, clearTimer]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    },
    [next, prev],
  );

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!touchStartRef.current) return;
      const dx = e.touches[0].clientX - touchStartRef.current.x;
      const dy = e.touches[0].clientY - touchStartRef.current.y;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
        if (dx > 0) prev();
        else next();
        touchStartRef.current = null;
      }
    },
    [next, prev],
  );

  const slide = slides[index];
  const price = slide ? convertPrice(Number(slide.price), currency) : 0;

  return (
    <section
      className="rounded-card group relative h-[440px] overflow-hidden border"
      onMouseEnter={() => setPointerInside(true)}
      onMouseLeave={() => setPointerInside(false)}
      onPointerEnter={() => setPointerInside(true)}
      onPointerLeave={() => setPointerInside(false)}
      onKeyDown={handleKeyDown}
      onTouchStart={(e: TouchEvent) => {
        touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchMove={handleTouchMove}
      onTouchEnd={() => {
        touchStartRef.current = null;
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.5 }}
          className="absolute inset-0 flex items-center justify-center p-6"
        >
          {slide && (
            <Link
              href={`/products/${slide.slug}`}
              className="glass rounded-card flex h-full w-full flex-col overflow-hidden border transition-all duration-300 hover:-translate-y-[2px]"
              aria-label={`View ${slide.name}`}
            >
              <div className="relative z-10 h-64 overflow-hidden bg-white/5">
                <ProductImage
                  src={slide.images?.[0]?.url ?? '/images/ACC-CAP-012/CAP1.png'}
                  alt={slide.name}
                  width={900}
                  height={900}
                  className="h-full w-full object-cover"
                  priority={index === 0}
                  sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw"
                />
              </div>
              <div className="flex flex-grow flex-col p-5">
                <span className="text-accent mb-2 text-xs font-medium">
                  {slide.stock === 0 ? 'Out of stock' : 'In stock'}
                </span>
                <h3 className="text-text font-semibold leading-snug">{slide.name}</h3>
                <div className="mt-auto flex items-baseline gap-2 pt-4">
                  <span className="text-text text-xl font-bold">{formatPrice(price)}</span>
                </div>
              </div>
            </Link>
          )}
        </motion.div>
      </AnimatePresence>

      {slides.length > 1 && (
        <>
          <button
            onClick={prev}
            aria-label="Previous slide"
            className="hover:bg-accent-hover absolute left-4 top-1/2 z-30 hidden -translate-y-1/2 rounded-full bg-black/60 p-2 text-white transition-colors group-hover:flex md:flex"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>
          <button
            onClick={next}
            aria-label="Next slide"
            className="hover:bg-accent-hover absolute right-4 top-1/2 z-30 hidden -translate-y-1/2 rounded-full bg-black/60 p-2 text-white transition-colors group-hover:flex md:flex"
          >
            <ChevronRight size={20} strokeWidth={2.5} />
          </button>
          <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index ? 'true' : undefined}
                className={`h-2 w-2 rounded-full transition-all duration-300 ${
                  i === index ? 'bg-accent' : 'bg-white/5 hover:bg-white/20'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
