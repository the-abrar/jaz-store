import { describe, expect, it, beforeEach } from 'vitest';
import { formatPrice } from '@/lib/utils';

describe('formatPrice - LKR', () => {
  it('formats whole numbers with two decimal places', () => {
    expect(formatPrice(1000)).toBe('Rs. 1,000.00');
  });

  it('formats decimal values', () => {
    expect(formatPrice(1000.5)).toBe('Rs. 1,000.50');
  });

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('Rs. 0.00');
  });

  it('formats string values', () => {
    expect(formatPrice('2500')).toBe('Rs. 2,500.00');
  });
});

describe('formatPrice - USD approx', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_USD_RATE = '300';
  });

  it('converts LKR to USD with approx prefix', () => {
    expect(formatPrice(3000, 'USD')).toBe('approx $10.00');
  });

  it('handles small amounts', () => {
    expect(formatPrice(300, 'USD')).toBe('approx $1.00');
  });

  it('handles zero USD', () => {
    expect(formatPrice(0, 'USD')).toBe('approx $0.00');
  });

  it('defaults to LKR when currency omitted', () => {
    expect(formatPrice(1000)).toBe('Rs. 1,000.00');
  });
});
