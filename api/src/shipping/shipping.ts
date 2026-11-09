export const SHIPPING_RATES = {
  standard: 350, // Rs. 350 flat
  freeOver: 10000, // Free shipping over Rs. 10,000
} as const;

export function calculateShipping(subtotal: number): number {
  if (subtotal >= SHIPPING_RATES.freeOver) return 0;
  return SHIPPING_RATES.standard;
}
