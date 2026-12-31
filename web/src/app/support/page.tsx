import { baseMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = baseMetadata({
  title: 'Support',
  description: 'Customer support and frequently asked questions for JAz Store Sri Lanka.',
  canonical: '/support',
});

const faqs = [
  {
    q: 'How do I place an order?',
    a: 'Browse products, add items to your cart, and complete checkout with your delivery details. You will see order updates in your account after purchase.',
  },
  {
    q: 'What currency are prices shown in?',
    a: 'JAz Store prices are listed in Sri Lankan Rupees (LKR). Currency conversion may be shown for convenience, but LKR is the store price basis.',
  },
  {
    q: 'How do I track my order?',
    a: 'Sign in and open the Orders page from your account menu to view order status and details.',
  },
  {
    q: 'Can I return an item?',
    a: 'Eligible items can be returned within 7 days of delivery. See the Refund Policy for eligibility and process details.',
  },
  {
    q: 'How do I become a seller?',
    a: 'Create an account, then use the Sell on JAz page to submit your store application. Approved sellers can list and manage products from the seller dashboard.',
  },
];

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
      <p className="text-accent mb-3 text-xs font-semibold uppercase tracking-wider">Help</p>
      <h1 className="text-text mb-4 text-3xl font-bold tracking-tight md:text-4xl">
        Customer Support
      </h1>
      <p className="text-muted mb-10 max-w-2xl text-sm leading-7">
        Need help with an order, account, or seller application? Start with the answers below or
        contact the JAz Store team through your account.
      </p>

      <div className="mb-10 grid gap-4 sm:grid-cols-2">
        <div className="rounded-card border border-white/10 bg-white/5 p-6">
          <h2 className="text-text mb-2 font-semibold">Order help</h2>
          <p className="text-muted mb-4 text-sm">
            Check your order status, delivery details, and recent purchases.
          </p>
          <Link href="/orders" className="text-accent hover:text-accent-hover text-sm font-medium">
            View orders
          </Link>
        </div>
        <div className="rounded-card border border-white/10 bg-white/5 p-6">
          <h2 className="text-text mb-2 font-semibold">Seller help</h2>
          <p className="text-muted mb-4 text-sm">
            Apply to sell or manage your store from the seller area.
          </p>
          <Link href="/sell" className="text-accent hover:text-accent-hover text-sm font-medium">
            Sell on JAz
          </Link>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-text text-xl font-semibold">Frequently asked questions</h2>
        {faqs.map((item) => (
          <div key={item.q} className="rounded-card border border-white/10 bg-white/5 p-5">
            <h3 className="text-text mb-2 font-medium">{item.q}</h3>
            <p className="text-muted text-sm leading-7">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
