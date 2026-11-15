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
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { add } = useToast();
  const { register } = useAuth();
  const { mergeGuestCart } = useCart();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const data = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(values),
      });
      const body = await data.json().catch(() => null);
      if (!data.ok) throw new Error(body?.message || 'Registration failed');
      register(body.accessToken, body.user);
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
      // After registration, role defaults to BUYER, so redirect to home
      router.push('/');
    } catch (err: any) {
      add({ title: 'Registration failed', description: err.message, variant: 'error' });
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
        <h1 className="text-text text-3xl font-bold tracking-tight">Create account</h1>
        <p className="text-muted mt-2">Join JAz Store</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full name"
          type="text"
          placeholder="Jane Doe"
          error={form.formState.errors.name?.message}
          {...form.register('name')}
        />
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
          {isLoading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      <p className="text-muted mt-8 text-center text-sm">
        Already have an account?{' '}
        <Link href="/login" className="text-accent hover:text-accent-hover font-medium">
          Sign in
        </Link>
      </p>
    </>
  );
}
