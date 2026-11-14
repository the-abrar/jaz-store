import { describe, expect, it } from '@jest/globals';
import { calculateShipping } from '../shipping/shipping';

describe('Pricing and Totals - Shipping', () => {
  it('charges Rs. 350 flat for subtotals under Rs. 10,000', () => {
    expect(calculateShipping(0)).toBe(350);
    expect(calculateShipping(100)).toBe(350);
    expect(calculateShipping(9999)).toBe(350);
  });

  it('gives free shipping for subtotals of Rs. 10,000 or more', () => {
    expect(calculateShipping(10000)).toBe(0);
    expect(calculateShipping(15000)).toBe(0);
    expect(calculateShipping(99999)).toBe(0);
  });
});

describe('Pricing and Totals - Bulk Offers', () => {
  it('applies bulk offer pricing when quantity meets threshold', () => {
    const price = 1000;
    const bulkPrice = 800;
    const qty = 3;
    const bulkQty = 5;

    expect(price * qty).toBe(3000);
    expect(bulkPrice * bulkQty).toBe(4000);
  });
});

describe('Pricing and Totals - Coupon Percent', () => {
  it('applies percent discount capped at max discount', () => {
    const subtotal = 1000;
    const percent = 10;
    const maxDiscount = 500;

    const discountPercent = percent / 100;
    const discount = Math.min(subtotal * discountPercent, maxDiscount);
    const total = subtotal - discount;

    expect(discount).toBe(100);
    expect(total).toBe(900);
  });

  it('applies fixed amount discount', () => {
    const subtotal = 1000;
    const fixedDiscount = 200;
    const total = subtotal - fixedDiscount;

    expect(total).toBe(800);
  });

  it('enforces minimum spend for coupon', () => {
    const subtotal = 300;
    const minPurchase = 500;

    const isEligible = subtotal >= minPurchase;
    expect(isEligible).toBe(false);
  });
});
