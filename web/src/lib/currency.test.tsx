import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { CurrencyProvider } from '@/lib/contexts/currency-context';
import { formatMoney, getUsdRate, useMoney } from '@/lib/currency';

function Probe() {
  const { format } = useMoney();
  const { primary, secondary } = format(3000);
  return (
    <div>
      <span data-testid="primary">{primary}</span>
      <span data-testid="secondary">{secondary}</span>
    </div>
  );
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_USD_RATE = '300';
});

afterEach(() => {
  delete process.env.NEXT_PUBLIC_USD_RATE;
  localStorage.removeItem('jaz_currency');
});

describe('formatMoney', () => {
  it('renders LKR primary with USD secondary', () => {
    const { primary, secondary, rate } = formatMoney(3000, 'LKR');
    expect(primary).toBe('Rs. 3,000.00');
    expect(secondary).toBe('≈ $10.00');
    expect(rate).toBe(300);
  });

  it('renders USD primary with LKR secondary', () => {
    const { primary, secondary, rate } = formatMoney(3000, 'USD');
    expect(primary).toBe('approx $10.00');
    expect(secondary).toBe('Rs. 3,000.00');
    expect(rate).toBe(300);
  });

  it('uses the default rate when env is unset', () => {
    delete process.env.NEXT_PUBLIC_USD_RATE;
    const { primary } = formatMoney(3000, 'USD');
    expect(primary).toBe('approx $10.00');
  });
});

describe('getUsdRate', () => {
  it('reads NEXT_PUBLIC_USD_RATE', () => {
    process.env.NEXT_PUBLIC_USD_RATE = '250';
    expect(getUsdRate()).toBe(250);
  });
});

describe('useMoney', () => {
  it('updates primary and secondary when currency switches LKR -> USD', () => {
    localStorage.setItem('jaz_currency', 'LKR');
    const { container, unmount } = render(
      <CurrencyProvider><Probe /></CurrencyProvider>,
    );
    const primaryEl = container.querySelector('[data-testid="primary"]');
    expect(primaryEl).not.toBeNull();
    expect(primaryEl!.textContent).toBe('Rs. 3,000.00');
    const secondaryEl = container.querySelector('[data-testid="secondary"]');
    expect(secondaryEl).not.toBeNull();
    expect(secondaryEl!.textContent).toBe('≈ $10.00');
    unmount();

    localStorage.setItem('jaz_currency', 'USD');
    const { container: usdContainer } = render(
      <CurrencyProvider><Probe /></CurrencyProvider>,
    );
    const usdPrimaryEl = usdContainer.querySelector('[data-testid="primary"]');
    expect(usdPrimaryEl).not.toBeNull();
    expect(usdPrimaryEl!.textContent).toBe('approx $10.00');
    const usdSecondaryEl = usdContainer.querySelector('[data-testid="secondary"]');
    expect(usdSecondaryEl).not.toBeNull();
    expect(usdSecondaryEl!.textContent).toBe('Rs. 3,000.00');
  });
});
