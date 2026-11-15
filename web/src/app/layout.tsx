import { ToastProvider } from '@/components/ui/toast';
import { AuthProvider } from '@/lib/auth-provider';
import { CartProvider } from '@/lib/cart-context';
import { CurrencyProvider } from '@/lib/contexts/currency-context';
import dynamic from 'next/dynamic';
import { Plus_Jakarta_Sans } from 'next/font/google';
import '@/app/globals.css';
import { getSiteUrl } from '@/lib/metadata';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

const AssistantChat = dynamic(
  () => import('@/components/assistant/AssistantChat').then((m) => m.AssistantChat),
  {
    ssr: false,
  },
);

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jaz',
  weight: ['200', '300', '400', '500', '600', '700', '800'],
  display: 'swap',
});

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
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${plusJakartaSans.className} bg-background text-text flex min-h-screen flex-col antialiased`}
      >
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
