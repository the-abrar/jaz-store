import { baseMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';

export const metadata: Metadata = baseMetadata({
  title: 'Terms of Service',
  description:
    'Terms of Service for JAz Store Sri Lanka covering buyer and seller responsibilities, pricing in LKR, orders, and platform use.',
  canonical: '/terms',
});

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
      <p className="text-accent mb-3 text-xs font-semibold uppercase tracking-wider">Legal</p>
      <h1 className="text-text mb-4 text-3xl font-bold tracking-tight md:text-4xl">
        Terms of Service
      </h1>
      <p className="text-muted mb-10 text-sm">Last updated: December 31, 2026</p>

      <div className="space-y-8 text-sm leading-7 text-muted">
        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">1. About JAz Store</h2>
          <p>
            JAz Store is an online marketplace operating in Sri Lanka that connects buyers and
            independent sellers. By accessing or using the platform, you agree to these Terms of
            Service.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">2. Accounts</h2>
          <p>
            You are responsible for maintaining the confidentiality of your account credentials and
            for all activity under your account. You must provide accurate information when
            registering, placing orders, or applying as a seller.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">3. Pricing and Payments</h2>
          <p>
            Product prices are displayed in Sri Lankan Rupees (LKR) unless otherwise indicated.
            Sellers are responsible for setting accurate prices, stock levels, and product details.
            JAz Store may display currency conversions for convenience; the checkout total in LKR is
            the payable amount unless a payment provider states otherwise.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">4. Orders</h2>
          <p>
            An order is confirmed when checkout is completed and accepted by the platform. JAz Store
            and sellers may cancel orders affected by stock issues, pricing errors, suspected fraud,
            or delivery limitations. If a paid order is cancelled, eligible refunds are handled under
            our Refund Policy.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">5. Buyer Responsibilities</h2>
          <p>
            Buyers must provide accurate delivery information, use lawful payment methods, and review
            product listings before purchase. Buyers must not misuse reviews, promotions, or dispute
            processes.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">6. Seller Responsibilities</h2>
          <p>
            Sellers must provide lawful, accurate listings, honor confirmed orders, ship items as
            described, and comply with applicable Sri Lankan laws. Sellers are responsible for
            product quality, warranty representations they make, and customer support for their
            products.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">7. Prohibited Use</h2>
          <p>
            You may not use JAz Store for fraud, counterfeit goods, illegal products, abuse,
            unauthorized access, or activity that harms buyers, sellers, or the platform.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">8. Limitation of Liability</h2>
          <p>
            JAz Store provides the marketplace platform on an as-available basis. To the extent
            permitted by law, JAz Store is not liable for indirect losses arising from use of the
            platform. Nothing in these terms limits rights that cannot be excluded under applicable
            law.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">9. Contact</h2>
          <p>
            For questions about these terms, use the Support page or contact the JAz Store team
            through official support channels listed on the site.
          </p>
        </section>
      </div>
    </div>
  );
}
