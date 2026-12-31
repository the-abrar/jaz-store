import { baseMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';

export const metadata: Metadata = baseMetadata({
  title: 'Refund Policy',
  description:
    'JAz Store 7-day return and refund policy for eligible orders placed in Sri Lanka.',
  canonical: '/refund-policy',
});

export default function RefundPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
      <p className="text-accent mb-3 text-xs font-semibold uppercase tracking-wider">Legal</p>
      <h1 className="text-text mb-4 text-3xl font-bold tracking-tight md:text-4xl">
        Return &amp; Refund Policy
      </h1>
      <p className="text-muted mb-10 text-sm">Last updated: December 31, 2026</p>

      <div className="space-y-8 text-sm leading-7 text-muted">
        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">7-Day Return Window</h2>
          <p>
            Eligible items may be returned within 7 days of delivery. To request a return, contact
            support with your order number, item details, and reason for the return.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">Eligibility</h2>
          <p>
            Returned items should be unused, in original condition, and include original packaging,
            tags, and accessories where applicable. Items damaged by misuse, missing parts, or
            returned outside the 7-day window may not be eligible.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">Non-Returnable Items</h2>
          <p>
            Certain items may be non-returnable for hygiene, safety, or legal reasons, including
            personal care items, perishable goods, digital goods, and custom-made products, unless
            they arrive damaged or incorrect.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">Refunds</h2>
          <p>
            After a return is received and inspected, approved refunds are issued to the original
            payment method where possible. Processing times depend on the payment provider and bank.
            Shipping fees may be non-refundable unless the return is due to a seller or delivery
            error.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">Damaged or Incorrect Items</h2>
          <p>
            If you receive a damaged, defective, or incorrect item, contact support within 7 days of
            delivery with photos and order details. We will coordinate with the seller to arrange a
            replacement or refund where eligible.
          </p>
        </section>
      </div>
    </div>
  );
}
