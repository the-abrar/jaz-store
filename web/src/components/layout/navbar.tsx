'use client';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-provider';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, ShoppingBag, X } from 'lucide-react';

const navLinks = [
  { name: 'Home', href: '/' },
  { name: 'Products', href: '#products' },
  { name: 'Categories', href: '#categories' },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  return (
    <header className="glass fixed left-0 right-0 top-0 z-40 border-b border-white/5">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="relative">
            <Image
              src="/logo/logo.png"
              alt="JAz Store"
              width={36}
              height={36}
              className="h-9 w-9 rounded-xl border border-white/10 object-contain ring-1 ring-white/10"
            />
            <div className="bg-accent/40 pointer-events-none absolute -inset-1 rounded-xl opacity-60 blur-[12px]" />
          </div>
          <span className="from-accent via-accent/80 to-hover clip-text hidden bg-gradient-to-r text-lg font-black tracking-tighter text-transparent sm:block">
            JAz Store
          </span>
        </Link>

        {!isAuthPage && (
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className={cn(
                  'text-muted transition-colors hover:text-white',
                  pathname === link.href ? 'text-accent' : '',
                )}
              >
                {link.name}
              </Link>
            ))}
            <a href="/cart" className="text-muted relative p-2 transition-colors hover:text-white">
              <ShoppingBag size={18} strokeWidth={2} />
            </a>
          </nav>
        )}

        <div className="flex items-center gap-2">
          {!isAuthPage && (
            <>
              {user ? (
                <div className="hidden items-center gap-3 border-l border-white/10 pl-4 md:flex">
                  <div className="text-right">
                    <p className="text-text text-sm font-semibold">{user.name}</p>
                    <p className="text-muted text-xs capitalize">{user.role}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => logout()}>
                    Sign out
                  </Button>
                </div>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-muted rounded-md px-4 py-2 text-sm font-medium transition-colors hover:text-white"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="bg-accent hover:bg-accent-hover rounded-md px-5 py-2.5 text-sm font-medium text-white transition-colors"
                  >
                    Get started
                  </Link>
                </>
              )}
            </>
          )}
          <button
            className="text-muted rounded-md p-2 transition-colors hover:bg-white/5 hover:text-white md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {open ? <X size={20} strokeWidth={2.5} /> : <Menu size={20} strokeWidth={2.5} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && !isAuthPage && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass shadow-card absolute left-0 right-0 top-16 border-b p-4 md:hidden"
          >
            {navLinks.map((link) => (
              <button
                key={link.name}
                onClick={() => setOpen(false)}
                className="text-muted block w-full py-3 text-left text-sm font-medium transition-colors hover:text-white"
              >
                {link.name}
              </button>
            ))}
            <div className="mt-4 border-t border-white/5 pt-4">
              {user ? (
                <button
                  onClick={() => {
                    setOpen(false);
                    logout();
                  }}
                  className="block w-full py-3 text-left text-sm font-medium text-red-400 transition-colors hover:text-red-300"
                >
                  Sign out
                </button>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-muted block w-full py-3 text-left text-sm font-medium transition-colors hover:text-white"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="bg-accent hover:bg-accent-hover mt-2 block w-full rounded-md py-3 text-center text-sm font-medium text-white transition-colors"
                  >
                    Get started
                  </Link>
                </>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
