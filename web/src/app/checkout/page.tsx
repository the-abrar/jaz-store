'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NoIndex } from '@/components/ui/no-index';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useCart } from '@/lib/cart-context';
import { PriceDisplay } from '@/components/ui/price-display';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import {
  ChevronRight,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RotateCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';

const steps = [
  { id: 'address', label: 'Address' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'payment', label: 'Payment' },
  { id: 'review', label: 'Review' },
];

function submitPayHereForm(redirect: { url: string; fields: Record<string, string> }) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = redirect.url;
  form.style.display = 'none';

  Object.entries(redirect.fields || {}).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = String(value ?? '');
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}

function CheckoutContent() {
  const { user } = useAuth();
  const { cart, itemCount, clear, mergeGuestCart, subtotal, shipping, total } = useCart();
  const searchParams = useSearchParams();
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [order, setOrder] = useState<any>(null);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'demo-card' | 'payhere'>('cod');
  const [cardNumber, setCardNumber] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponValid, setCouponValid] = useState(false);

  useEffect(() => {
    document.title = 'Checkout | JAz Store';
    if (!user && typeof window !== 'undefined') {
      // Guest cart - will merge on login
    }
    if (user) {
      loadAddresses();
    }
  }, [user]);

  useEffect(() => {
    const payment = searchParams.get('payment');
    if (payment === 'cancelled') {
      setError('PayHere payment was cancelled. You can try again.');
      setStepIndex(2);
    }
  }, [searchParams]);

  const loadAddresses = async () => {
    try {
      const data = await apiClient.get('/addresses');
      setAddresses(data);
      if (data.length > 0 && !selectedAddressId) {
        const def = data.find((a: any) => a.isDefault);
        setSelectedAddressId(def ? def.id : data[0].id);
      }
    } catch {
      /* ignore */
    }
  };

  const validateCoupon = async () => {
    if (!couponCode) return;
    try {
      const data = await apiClient.post('/checkout/coupon/validate', { code: couponCode });
      setCouponValid(true);
      setCouponDiscount(data?.discount ?? 0);
    } catch {
      setCouponValid(false);
    }
  };

  const placeOrder = async () => {
    if (!user) {
      setError('Please sign in to place an order');
      return;
    }
    if (!selectedAddressId) {
      setError('Please select an address');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.post('/checkout/order', {
        addressId: selectedAddressId,
        paymentMethod,
        cardNumber: paymentMethod === 'demo-card' ? cardNumber : undefined,
      });

      if (paymentMethod === 'payhere' && data?.payment?.redirect?.url) {
        setOrder(data);
        submitPayHereForm(data.payment.redirect);
        return;
      }

      setOrder(data);
      setSuccess(true);
      await clear();
    } catch (err: any) {
      setError(err.message || 'Order failed');
      setLoading(false);
    }
  };

  const currentStep = steps[stepIndex];
  const progress = (stepIndex / (steps.length - 1)) * 100;

  if (success && order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/10">
          <ShieldCheck className="h-12 w-12 text-emerald-400" />
        </div>
        <h1 className="text-text mb-2 text-3xl font-bold">Order Placed</h1>
        <p className="text-muted mb-6">
          Thank you for your order. Your order number is{' '}
          <span className="text-text font-mono">{order.orderNumber}</span>.
        </p>
        <div className="rounded-card mb-8 border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex justify-between">
            <span className="text-muted">Order Total</span>
            <span className="text-text font-bold"><PriceDisplay amount={order.total} /></span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Payment Method</span>
            <span className="text-text">{order.paymentMethod}</span>
          </div>
          <div className="text-muted flex justify-between text-sm">
            <span>Status</span>
            <span>{order.status}</span>
          </div>
        </div>
        <div className="flex gap-3">
          <Button asChild>
            <Link href="/orders">View Orders</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
        <h2 className="text-text mb-2 text-2xl font-bold">Sign in to checkout</h2>
        <p className="text-muted mb-6">You need to be signed in to place an order.</p>
        <div className="flex gap-3">
          <Link
            href="/login?returnUrl=/checkout"
            className="bg-accent hover:bg-accent-hover rounded-md px-8 py-3 text-sm font-medium text-white transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="text-muted rounded-md border border-white/10 px-8 py-3 text-sm font-medium transition-colors hover:bg-white/5"
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <NoIndex />
      {error && (
        <div className="mb-6 rounded-md border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Step Progress */}
      <div className="mb-8">
        <div className="mb-4 flex items-center gap-2">
          <div className="h-1 w-full rounded-full bg-white/10">
            <div className="bg-accent h-full rounded-full" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-muted text-xs">{currentStep.label}</span>
        </div>
        <div className="text-muted flex items-center justify-between text-xs font-medium">
          {steps.map((s, i) => (
            <div key={s.id} className="flex flex-col items-center gap-1">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                  i <= stepIndex
                    ? 'bg-accent text-white'
                    : 'text-muted border border-white/10 bg-white/10'
                }`}
              >
                {i + 1}
              </span>
              <span className={i <= stepIndex ? 'text-text' : 'text-muted'}>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Steps */}
        <div className="space-y-6 lg:col-span-8">
          {stepIndex === 0 && (
            <div className="glass rounded-card border p-6">
              <h3 className="text-text mb-4 font-semibold">Shipping Address</h3>
              {addresses.length > 0 ? (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`flex w-full items-center gap-3 rounded-md border p-3 transition-colors ${
                        selectedAddressId === addr.id
                          ? 'bg-accent/10 border-accent text-text'
                          : 'text-muted border-white/10 bg-white/5 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <input
                        type="radio"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="accent-accent focus:ring-accent rounded text-white"
                      />
                      <div>
                        <p className="text-sm font-medium">
                          {addr.firstName} {addr.lastName}
                        </p>
                        <p className="text-muted text-xs">
                          {addr.address1}, {addr.city}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <p className="text-muted">No addresses saved.</p>
                  <Button
                    onClick={() => {
                      window.location.href = '/account/addresses';
                    }}
                    className="bg-accent hover:bg-accent-hover w-auto"
                  >
                    Add Address
                  </Button>
                </div>
              )}
            </div>
          )}
          {stepIndex === 1 && (
            <div className="glass rounded-card border p-6">
              <h3 className="text-text mb-4 font-semibold">Shipping Method</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-md border border-white/10 bg-white/5 p-3">
                  <div>
                    <p className="text-text font-medium">Standard Delivery</p>
                    <p className="text-muted text-sm">3-5 business days</p>
                  </div>
                  <span
                    className={
                      shipping === 0 ? 'font-medium text-emerald-400' : 'text-accent font-medium'
                    }
                  >
                    {shipping === 0 ? 'FREE' : <PriceDisplay amount={shipping} />}
                  </span>
                </div>
              </div>
            </div>
          )}
          {stepIndex === 2 && (
            <div className="glass rounded-card border p-6">
              <h3 className="text-text mb-4 font-semibold">Payment Method</h3>
              <div className="space-y-4">
                <label className="flex cursor-pointer items-center justify-between rounded-md border p-3 transition-colors hover:border-white/20">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="accent-accent focus:ring-accent rounded text-white"
                      />
                      <div className="absolute inset-0 rounded-full border border-white/20"></div>
                    </div>
                    <div>
                      <p className="text-text font-medium">Cash on Delivery</p>
                      <p className="text-muted text-sm">Pay when you receive your order</p>
                    </div>
                  </div>
                  <span className="text-accent font-medium">
                    <PriceDisplay amount={shipping > 0 ? shipping : 0} />
                  </span>
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-md border p-3 transition-colors hover:border-white/20">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'payhere'}
                        onChange={() => setPaymentMethod('payhere')}
                        className="accent-accent focus:ring-accent rounded text-white"
                      />
                      <div className="absolute inset-0 rounded-full border border-white/20"></div>
                    </div>
                    <div>
                      <p className="text-text font-medium">PayHere</p>
                      <p className="text-muted text-sm">Pay securely with PayHere (cards / wallets in Sri Lanka)</p>
                    </div>
                  </div>
                  <span className="text-accent font-medium">LKR</span>
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-md border p-3 transition-colors hover:border-white/20">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'demo-card'}
                        onChange={() => setPaymentMethod('demo-card')}
                        className="accent-accent focus:ring-accent rounded text-white"
                      />
                      <div className="absolute inset-0 rounded-full border border-white/20"></div>
                    </div>
                    <div>
                      <p className="text-text font-medium">Demo Card</p>
                      <p className="text-muted text-sm">Test payment (no real charge)</p>
                    </div>
                  </div>
                  <span className="text-accent font-medium"><PriceDisplay amount={0} /></span>
                </label>
                {paymentMethod === 'demo-card' && (
                  <div className="rounded-md border border-white/10 bg-white/5 p-4">
                    <Input
                      label="Card Number"
                      placeholder="4242 4242 4242 4242 (succeeds)"
                      value={cardNumber}
                      onChange={(e) =>
                        setCardNumber(
                          e.target.value.replace(/\s/g, '').replace(/(\d{4})(?=\d)/g, '$1 '),
                        )
                      }
                    />
                    <p className="text-muted mt-2 text-xs">
                      <span className="text-emerald-400">4242 4242 4242 4242</span> succeeds •{' '}
                      <span className="text-red-400">4000 0000 0000 0002</span> fails
                    </p>
                    <p className="mt-1 text-xs text-emerald-400">Demo payment, no real charge</p>
                  </div>
                )}
              </div>
            </div>
          )}
          {stepIndex === 3 && (
            <div className="glass rounded-card border p-6">
              <h3 className="text-text mb-4 font-semibold">Order Review</h3>
              <div className="mb-4 rounded-md border border-white/10 bg-white/5 p-3 text-sm">
                <p className="text-muted">
                  Payment method:{' '}
                  <span className="text-text font-medium">
                    {paymentMethod === 'payhere'
                      ? 'PayHere'
                      : paymentMethod === 'demo-card'
                        ? 'Demo Card'
                        : 'Cash on Delivery'}
                  </span>
                </p>
              </div>
              <div className="space-y-4">
                {cart?.items.map((item, index) => (
                  <div
                    key={item.id || `${item.productId || 'item'}-${item.variantId ?? 'default'}-${index}`}
                    className="flex gap-3"
                  >
                    <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/5">
                      <Image
                        src={item.product.images?.[0]?.url ?? '/images/ACC-CAP-012/CAP1.png'}
                        alt={item.product.name}
                        width={64}
                        height={64}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        sizes="64px"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="text-text font-medium">{item.product.name}</p>
                      {item.variantValue && (
                        <p className="text-muted text-xs">
                          {item.variantName}: {item.variantValue}
                        </p>
                      )}
                    </div>
                    <span className="text-text text-right font-medium">
                      <PriceDisplay amount={Number(item.product.price) * item.quantity} />
                    </span>
                  </div>
                ))}
                <div className="space-y-2 border-t border-white/10 pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Subtotal</span>
                    <span><PriceDisplay amount={subtotal} /></span>
                  </div>
                  {shipping > 0 ? (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted">Shipping</span>
                      <span><PriceDisplay amount={shipping} /></span>
                    </div>
                  ) : (
                    <div className="flex justify-between text-sm text-emerald-400">
                      <span className="text-muted">Shipping</span>
                      <span>Free</span>
                    </div>
                  )}
                  {couponValid && couponDiscount > 0 && (
                    <div className="flex justify-between text-sm text-emerald-400">
                      <span className="text-muted">Coupon Discount</span>
                      <span>- <PriceDisplay amount={couponDiscount} /></span>
                    </div>
                  )}
                  <div className="text-accent flex justify-between border-t border-white/10 pt-2 font-bold">
                    <span>Total</span>
                    <span><span><PriceDisplay amount={total} /></span></span>
                  </div>
                </div>
                {couponCode && !couponValid && (
                  <p className="text-xs text-red-400">Invalid coupon code</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Coupon + Summary */}
        <div className="lg:col-span-4">
          <div className="glass rounded-card border p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-text font-semibold">Order Summary</h3>
            </div>
            <div className="space-y-4">
              {cart?.items.map((item) => (
                <div key={item.id} className="flex gap-3 text-sm">
                  <div className="flex-1">
                    <p className="text-text font-medium">{item.product.name}</p>
                    <p className="text-muted text-xs">{item.quantity}x</p>
                  </div>
                  <span className="text-text font-medium">
                    <PriceDisplay amount={Number(item.product.price) * item.quantity} />
                  </span>
                </div>
              ))}
              <div className="space-y-2 border-t border-white/10 pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Subtotal</span>
                  <span><PriceDisplay amount={subtotal} /></span>
                </div>
                {shipping > 0 ? (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Shipping</span>
                    <span><PriceDisplay amount={shipping} /></span>
                  </div>
                ) : (
                  <div className="flex justify-between text-sm text-emerald-400">
                    <span className="text-muted">Shipping</span>
                    <span>Free</span>
                  </div>
                )}
                {couponValid && couponDiscount > 0 && (
                  <div className="flex justify-between text-sm text-emerald-400">
                    <span className="text-muted">Coupon Discount</span>
                    <span>- <PriceDisplay amount={couponDiscount} /></span>
                  </div>
                )}
                <div className="text-accent flex justify-between border-t border-white/10 pt-2 font-bold">
                  <span>Total</span>
                  <span><span><PriceDisplay amount={total} /></span></span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="text-muted mb-3 text-sm font-medium">Coupon Code</h4>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={validateCoupon}
                  disabled={loading || !couponCode}
                  className="w-auto"
                >
                  Apply
                </Button>
              </div>
            </div>

            <Button
              onClick={placeOrder}
              disabled={loading || !selectedAddressId || itemCount === 0}
              className="bg-accent hover:bg-accent-hover w-full py-4 text-white"
            >
              {loading ? (
                <>
                  <RotateCw className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : stepIndex < steps.length - 1 ? (
                <>
                  Continue <ChevronRight size={16} strokeWidth={2} className="ml-2" />
                </>
              ) : (
                'Place Order'
              )}
            </Button>
            {stepIndex < steps.length - 1 && !loading && (
              <button
                onClick={() => setStepIndex((i) => Math.min(i + 1, steps.length - 1))}
                className="text-muted mt-3 w-full rounded-md border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium transition-colors hover:text-white"
              >
                Go to next step
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className=\"mx-auto max-w-7xl px-4 py-24 text-center text-muted\">Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
