import { AssistantChat } from '@/components/assistant/AssistantChatLoader';
import { ToastProvider } from '@/components/ui/toast';
import { AuthProvider } from '@/lib/auth-provider';
import { CartProvider } from '@/lib/cart-context';
import { CurrencyProvider } from '@/lib/contexts/currency-context';
import '@/app/globals.css';
import { getSiteUrl, isStaging } from '@/lib/metadata';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    template: '%s | JAz Store',
    default: 'JAz Store',
  },
  description: 'Premium essentials for the modern buyer.',
  icons: {
    icon: '/logo/logo.png',
    apple: '/logo/logo.png',
  },
  openGraph: {
    title: 'JAz Store',
    description: 'Premium essentials for the modern buyer.',
    images: ['/logo/logo.png'],
  },
  ...(isStaging() ? { noindex: true } : {}),
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-text flex min-h-screen flex-col antialiased">
        <div className="ambient-orbs">
          <div className="orb orb-1" />
          <div className="orb orb-2" />
          <div className="orb orb-3" />
        </div>
        <div className="ambient-noise" />
        <AuthProvider>
          <ToastProvider>
            <CartProvider>
              <CurrencyProvider>
                {children}
                <AssistantChat />
              </CurrencyProvider>
            </CartProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
