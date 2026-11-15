'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NoIndex } from '@/components/ui/no-index';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/lib/auth-provider';
import { useCart } from '@/lib/cart-context';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

function isLocalUrl(url: string | null): url is string {
  if (!url) return false;
  return url.startsWith('/') && !url.startsWith('//');
}

export default function LoginPage() {
  const router = useRouter();
  const { add } = useToast();
  const { login } = useAuth();
  const { mergeGuestCart } = useCart();
  const [isLoading, setIsLoading] = useState(false);

  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const returnUrl = searchParams.get('returnUrl');

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const data = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(values),
      });
      const body = await data.json().catch(() => null);
      if (!data.ok) throw new Error(body?.message || 'Login failed');
      login(body.accessToken, body.user);
      // Merge guest cart from localStorage into user cart
      try {
        const guestCart = (() => {
          if (typeof window === 'undefined') return [];
          try {
            const raw = localStorage.getItem('jaz_guest_cart');
            return raw ? JSON.parse(raw) : [];
          } catch {
            return [];
          }
        })();
        if (guestCart.length > 0) {
          await mergeGuestCart(guestCart);
        }
      } catch {
        /* ignore merge failures */
      }
      // Redirect honoring returnUrl, then role-based fallback
      const defaultHref =
        body.user.role === 'ADMIN'
          ? '/admin/overview'
          : body.user.role === 'SELLER'
            ? '/seller/overview'
            : '/';
      router.push(isLocalUrl(returnUrl) ? returnUrl : defaultHref);
    } catch (err: any) {
      add({ title: 'Login failed', description: err.message, variant: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <NoIndex />
      <div className="mb-8 flex flex-col items-center">
        <div className="relative mb-4">
          <Image
            src="/logo/logo.png"
            alt="JAz Store"
            width={56}
            height={56}
            className="h-14 w-14 rounded-xl border border-white/10 object-contain ring-1 ring-white/10"
          />
          <div className="bg-accent/40 pointer-events-none absolute -inset-1 rounded-xl opacity-50 blur-[12px]" />
        </div>
        <h1 className="text-text text-3xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-muted mt-2">Sign in to your account</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          error={form.formState.errors.email?.message}
          {...form.register('email')}
        />
        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <p className="text-muted mt-8 text-center text-sm">
        Don't have an account?{' '}
        <Link href="/register" className="text-accent hover:text-accent-hover font-medium">
          Create one
        </Link>
      </p>
    </>
  );
}
