import { baseMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';

export const metadata: Metadata = baseMetadata({
  title: 'Privacy Policy',
  description:
    'Privacy Policy for JAz Store explaining how we collect, use, and protect customer and seller data.',
  canonical: '/privacy',
});

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
      <p className="text-accent mb-3 text-xs font-semibold uppercase tracking-wider">Legal</p>
      <h1 className="text-text mb-4 text-3xl font-bold tracking-tight md:text-4xl">
        Privacy Policy
      </h1>
      <p className="text-muted mb-10 text-sm">Last updated: December 31, 2026</p>

      <div className="space-y-8 text-sm leading-7 text-muted">
        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">1. Information We Collect</h2>
          <p>
            We collect information you provide when creating an account, placing orders, applying as
            a seller, or contacting support. This may include your name, email address, phone
            number, delivery address, store details, and order history.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">2. How We Use Data</h2>
          <p>
            We use personal data to operate JAz Store, process orders, manage accounts, provide
            customer support, prevent fraud, improve the platform, and send service-related
            notifications such as order and account updates.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">3. Cookies and Authentication</h2>
          <p>
            JAz Store uses cookies and local storage for essential session and storefront behavior.
            Authentication refresh tokens are handled using httpOnly cookies where supported, which
            helps reduce exposure to client-side script access. You can control browser cookies, but
            disabling them may affect sign-in and checkout.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">4. Payments</h2>
          <p>
            Payments are processed through configured payment providers. JAz Store does not store
            full card numbers or CVV data on its application servers. Payment providers may process
            data under their own security and privacy obligations.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">5. Sharing</h2>
          <p>
            We share relevant order information with sellers and delivery partners as needed to
            fulfill purchases. We may also share data with service providers that support hosting,
            analytics, payment processing, and security, or when required by law.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">6. Data Security</h2>
          <p>
            We apply reasonable technical and organizational safeguards to protect personal data.
            No online system is completely secure, so users should also protect their account
            credentials and devices.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-text text-lg font-semibold">7. Your Choices</h2>
          <p>
            You may request access to or correction of your account information through your account
            settings or support. You may also request account-related assistance through the Support
            page.
          </p>
        </section>
      </div>
    </div>
  );
}
