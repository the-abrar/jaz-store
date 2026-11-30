/* global setInterval, clearInterval */

'use client';

import { CartDrawer } from '@/components/cart/CartDrawer';
import { Button } from '@/components/ui/button';
import { apiClient, createPoller } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import { useCart } from '@/lib/cart-context';
import { useCurrency } from '@/lib/contexts/currency-context';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronDown,
  Heart,
  Loader2,
  Menu,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';

const navLinks = [
  { name: 'Home', href: '/' },
  { name: 'Products', href: '/products' },
  { name: 'Categories', href: '/products' },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const { cart, itemCount, isLoading, clear: clearCart } = useCart();
  const [open, setOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  // Notifications
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const { currency, setCurrency } = useCurrency();

  // Search suggestions
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<{
    products: any[];
    categories: any[];
  }>({ products: [], categories: [] });
  const [searchOpen, setSearchOpen] = useState(false);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchController = useRef<AbortController | null>(null);

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    if (searchController.current) {
      searchController.current.abort();
      searchController.current = null;
    }
    if (val.trim().length < 2) {
      setSearchSuggestions({ products: [], categories: [] });
      setSearchOpen(false);
      return;
    }
    searchDebounce.current = setTimeout(async () => {
      searchController.current = new AbortController();
      try {
        const res = await apiClient.get(`/products/suggest?q=${encodeURIComponent(val)}`, {
          signal: searchController.current.signal,
        });
        setSearchSuggestions(res ?? { products: [], categories: [] });
        setSearchOpen(true);
      } catch {
        /* ignore */
      }
    }, 300);
  };

  const navigateToSearch = () => {
    if (searchQuery.trim()) {
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await apiClient.get('/notifications/unread-count');
      setUnreadCount(res?.unreadCount ?? 0);
      const list = await apiClient.get('/notifications?limit=10');
      setNotifications(list?.notifications ?? []);
    } catch {
      /* ignore */
    }
  };

  const userRef = useRef(user);
  userRef.current = user;

  const notifPollerRef = useRef(
    createPoller({
      fn: fetchNotifications,
      intervalMs: 30_000,
      shouldStop: () => !userRef.current,
    }),
  );

  useEffect(() => {
    if (!user) {
      notifPollerRef.current.stop();
      return;
    }
    notifPollerRef.current.start();
    return () => notifPollerRef.current.stop();
  }, [user]);

  // Close the mobile nav drawer on route change and when the assistant opens.
  // Only one overlay at a time.
  useEffect(() => {
    const onCloseNav = () => setOpen(false);
    window.addEventListener('jaz:close-nav', onCloseNav);
    return () => window.removeEventListener('jaz:close-nav', onCloseNav);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const markRead = async (id: string) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      /* ignore */
    }
  };

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await clearCart();
    } catch {
      /* ignore */
    }
    try {
      await logout();
    } catch {
      /* ignore */
    }
    setSigningOut(false);
    await router.push('/');
  };

  return (
    <header className="glass-strong fixed left-0 right-0 top-0 z-40 border-b border-white/5">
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
          <span className="text-gradient font-black tracking-tighter">JAz Store</span>
        </Link>

        {!isAuthPage && (
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <div className="relative max-w-md flex-1">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={handleSearchChange}
                onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
                className="focus:border-accent focus:ring-accent placeholder:text-muted input-glass w-full rounded-md border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white"
              />
              <Search
                size={16}
                strokeWidth={2}
                className="text-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              />
              {searchOpen && searchSuggestions.products.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="bg-background shadow-card absolute z-50 mt-1 w-full rounded-md border border-white/10"
                >
                  <div className="px-3 py-2">
                    <p className="text-muted text-[10px] uppercase tracking-wider">Products</p>
                    {searchSuggestions.products.map((p) => (
                      <Link
                        key={p.id}
                        href={`/products/${p.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="text-text block px-3 py-2 text-sm transition-colors hover:bg-white/5"
                      >
                        {p.name}
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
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
            <Link
              href="/wishlist"
              className="text-muted relative p-2 transition-colors hover:text-white"
            >
              <Heart size={18} strokeWidth={2} />
            </Link>
            <button
              onClick={() => setCartOpen(true)}
              className="text-muted relative p-2 transition-colors hover:text-white"
              aria-label="Shopping cart"
            >
              <ShoppingBag size={18} strokeWidth={2} />
              {itemCount > 0 && (
                <span className="bg-accent absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full px-[2px]">
                  <span className="text-text text-[10px] font-bold leading-none">
                    {itemCount > 9 ? '9+' : itemCount}
                  </span>
                </span>
              )}
            </button>
          </nav>
        )}

        <div className="flex items-center gap-2">
          {!isAuthPage && (
            <>
              {user ? (
                <div className="relative hidden items-center gap-3 border-l border-white/10 pl-4 md:flex">
                  <div className="text-right">
                    <p className="text-text text-sm font-semibold">{user.name}</p>
                    <p className="text-muted text-xs capitalize">{user.role}</p>
                  </div>
                  <button
                    onClick={() => setAccountOpen((o) => !o)}
                    className="text-muted rounded-md p-1.5 transition-colors hover:bg-white/5 hover:text-white"
                    aria-label="Account menu"
                  >
                    <ChevronDown size={16} strokeWidth={2.5} />
                  </button>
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
              {!isAuthPage && user && (
                <div className="relative">
                  <button
                    onClick={() => setNotificationsOpen((o) => !o)}
                    className="text-muted relative p-2 transition-colors hover:bg-white/5 hover:text-white"
                    aria-label="Notifications"
                  >
                    <Bell size={18} strokeWidth={2} />
                    {unreadCount > 0 && (
                      <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 px-[2px]">
                        <span className="text-text text-[10px] font-bold leading-none">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      </span>
                    )}
                  </button>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="glass shadow-card absolute right-0 top-16 z-50 w-64 overflow-hidden rounded-lg border border-white/10"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="border-b border-white/10 p-3">
                        <p className="text-text text-xs font-semibold uppercase tracking-wider">
                          Notifications
                        </p>
                        <button
                          onClick={() => {
                            apiClient.patch('/notifications/read-all');
                            setUnreadCount(0);
                            setNotifications((prev) =>
                              prev.map((n) => ({ ...n, readAt: new Date().toISOString() })),
                            );
                            setNotificationsOpen(false);
                          }}
                          className="text-accent hover:text-accent-hover text-xs"
                        >
                          Mark all as read
                        </button>
                      </div>
                      <div className="max-h-96 overflow-y-auto p-2">
                        {notifications.length === 0 ? (
                          <p className="text-muted py-4 text-center text-xs">No notifications</p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              onClick={() => {
                                markRead(n.id);
                                setNotificationsOpen(false);
                                if (n.link) router.push(n.link);
                              }}
                              className={`w-full p-3 text-left transition-colors hover:bg-white/5 ${!n.readAt ? 'bg-white/5' : ''}`}
                            >
                              <div className="flex items-start gap-2">
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/5">
                                  <span className="text-muted text-[10px]">
                                    {n.type.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-text truncate text-xs font-medium">
                                    {n.title}
                                  </p>
                                  <p className="text-muted truncate text-[10px]">{n.body ?? ''}</p>
                                </div>
                              </div>
                              {!n.readAt && (
                                <span className="bg-accent h-2 w-2 shrink-0 rounded-full" />
                              )}
                            </button>
                          ))
                        )}
                        <div className="border-t border-white/10 pt-2">
                          <Link
                            href="/notifications"
                            className="text-accent block w-full px-3 py-2.5 text-center text-sm transition-colors hover:bg-white/5"
                          >
                            View all notifications
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
              {!isAuthPage && (
                <div className="relative">
                  <button
                    onClick={() => setCurrencyOpen((o) => !o)}
                    className="text-muted relative p-2 transition-colors hover:bg-white/5 hover:text-white"
                    aria-label="Currency switcher"
                    aria-expanded={currencyOpen}
                  >
                    {currency}
                    <ChevronDown size={14} strokeWidth={2} className="ml-1" />
                  </button>
                  {currencyOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="glass-strong shadow-card absolute right-0 top-full z-50 mt-1 w-20 overflow-hidden rounded-lg border border-white/10"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {['LKR', 'USD'].map((c) => (
                        <button
                          key={c}
                          onClick={() => {
                            setCurrency(c as 'LKR' | 'USD');
                            setCurrencyOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left text-sm transition-colors ${
                            c === currency
                              ? 'bg-accent text-white'
                              : 'text-muted hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </div>
              )}
            </>
          )}
          <button
            className="text-muted rounded-md p-2 transition-colors hover:bg-white/5 hover:text-white md:hidden"
            onClick={() => {
              window.dispatchEvent(new Event('jaz:close-assistant'));
              setOpen((o) => !o);
            }}
            aria-label="Toggle menu"
          >
            {open ? <X size={20} strokeWidth={2.5} /> : <Menu size={20} strokeWidth={2.5} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && !isAuthPage && (
          <>
            <div
              className="fixed inset-0 z-[49] bg-black/40 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <motion.nav
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="glass shadow-card absolute left-0 right-0 top-16 z-50 border-b p-4 md:hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {navLinks.map((link) => (
                <button
                  key={link.name}
                  onClick={() => setOpen(false)}
                  className="text-muted block w-full min-h-[44px] py-3 text-left text-sm font-medium transition-colors hover:text-white"
                >
                  {link.name}
                </button>
              ))}
              <div className="mt-4 border-t border-white/5 pt-4">
                <Link
                  href="/wishlist"
                  onClick={() => setOpen(false)}
                  className="text-muted block w-full min-h-[44px] py-3 text-left text-sm font-medium transition-colors hover:text-white"
                >
                  Wishlist
                </Link>
                <button
                  onClick={() => {
                    setOpen(false);
                    setCartOpen(true);
                  }}
                  className="text-muted block w-full min-h-[44px] py-3 text-left text-sm font-medium transition-colors hover:text-white"
                >
                  Cart ({itemCount})
                </button>
                {user ? (
                  <button
                    onClick={() => {
                      setOpen(false);
                      handleLogout();
                    }}
                    disabled={signingOut}
                    className={cn(
                      'block w-full min-h-[44px] py-3 text-left text-sm font-medium transition-colors',
                      signingOut
                        ? 'pointer-events-none opacity-50'
                        : 'text-red-400 hover:text-red-300',
                    )}
                  >
                    {signingOut ? 'Signing out...' : 'Sign out'}
                  </button>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="text-muted block w-full min-h-[44px] py-3 text-left text-sm font-medium transition-colors hover:text-white"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/register"
                      className="bg-accent hover:bg-accent-hover mt-2 block w-full rounded-md min-h-[44px] py-3 text-center text-sm font-medium text-white transition-colors"
                    >
                      Get started
                    </Link>
                  </>
                )}
              </div>
            </motion.nav>
          </>
        )}

        {cartOpen && <CartDrawer onClose={() => setCartOpen(false)} />}

        {accountOpen && user && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass shadow-card absolute right-0 top-16 w-48 overflow-hidden rounded-lg border border-white/10"
            onClick={() => setAccountOpen(false)}
          >
            <div className="space-y-1 p-3" onClick={(e) => e.stopPropagation()}>
              {user.role === 'ADMIN' && (
                <Link
                  href="/admin/overview"
                  className="text-muted block px-4 py-2.5 text-sm transition-colors hover:bg-white/5 hover:text-white"
                >
                  Admin Panel
                </Link>
              )}
              {(user.role === 'SELLER' || user.role === 'ADMIN') && (
                <Link
                  href="/seller/overview"
                  className="text-muted block px-4 py-2.5 text-sm transition-colors hover:bg-white/5 hover:text-white"
                >
                  Seller Dashboard
                </Link>
              )}
              <Link
                href="/orders"
                className="text-muted block px-4 py-2.5 text-sm transition-colors hover:bg-white/5 hover:text-white"
              >
                Orders
              </Link>
              <Link
                href="/account/addresses"
                className="text-muted block px-4 py-2.5 text-sm transition-colors hover:bg-white/5 hover:text-white"
              >
                Addresses
              </Link>
              <Link
                href="/wishlist"
                className="text-muted block px-4 py-2.5 text-sm transition-colors hover:bg-white/5 hover:text-white"
              >
                Wishlist
              </Link>
              <button
                onClick={() => {
                  setAccountOpen(false);
                  handleLogout();
                }}
                disabled={signingOut}
                className={cn(
                  'block w-full px-4 py-2.5 text-sm transition-colors',
                  signingOut
                    ? 'pointer-events-none opacity-50'
                    : 'text-red-400 hover:bg-red-500/10',
                )}
              >
                {signingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
