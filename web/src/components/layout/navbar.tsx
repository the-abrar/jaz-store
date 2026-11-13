/* global setInterval, clearInterval */

'use client';

import { CartDrawer } from '@/components/cart/CartDrawer';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-provider';
import { useCart } from '@/lib/cart-context';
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
  ShoppingBag,
  Search,
  User as UserIcon,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useCurrency } from '@/lib/contexts/currency-context';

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
  const [searchSuggestions, setSearchSuggestions] = useState<{ products: any[]; categories: any[] }>({ products: [], categories: [] });
  const [searchOpen, setSearchOpen] = useState(false);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    if (!val.trim()) {
      setSearchSuggestions({ products: [], categories: [] });
      setSearchOpen(false);
      return;
    }
    searchDebounce.current = setTimeout(async () => {
      try {
        const res = await apiClient.get(`/products/suggest?q=${encodeURIComponent(val)}`);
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

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const markRead = async (id: string) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)));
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
    <header className="bg-background/80 fixed left-0 right-0 top-0 z-40 border-b border-white/10 backdrop-blur-md">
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
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={handleSearchChange}
                onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
                className="w-full rounded-md border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-accent focus:ring-accent placeholder:text-muted"
              />
              <Search size={16} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              {searchOpen && searchSuggestions.products.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute z-50 mt-1 w-full rounded-md border border-white/10 bg-background shadow-card"
                >
                  <div className="px-3 py-2">
                    <p className="text-[10px] text-muted uppercase tracking-wider">Products</p>
                    {searchSuggestions.products.map((p) => (
                      <Link
                        key={p.id}
                        href={`/products/${p.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="block px-3 py-2 text-sm text-text transition-colors hover:bg-white/5"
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
                          <span className="bg-red-500 absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full px-[2px]">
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
                          className="glass shadow-card absolute right-0 top-16 w-64 overflow-hidden rounded-lg border border-white/10 z-50"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="p-3 border-b border-white/10">
                            <p className="text-xs font-semibold text-text uppercase tracking-wider">Notifications</p>
                            <button
                              onClick={() => {
                                apiClient.patch('/notifications/read-all');
                                setUnreadCount(0);
                                setNotifications((prev) => prev.map((n) => ({ ...n, readAt: new Date().toISOString() })));
                                setNotificationsOpen(false);
                              }}
                              className="text-accent text-xs hover:text-accent-hover"
                            >
                              Mark all as read
                            </button>
                          </div>
                          <div className="p-2 max-h-96 overflow-y-auto">
                            {notifications.length === 0 ? (
                              <p className="text-xs text-muted text-center py-4">No notifications</p>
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
                                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/5 shrink-0">
                                      <span className="text-[10px] text-muted">{n.type.charAt(0).toUpperCase()}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs text-text font-medium truncate">{n.title}</p>
                                      <p className="text-[10px] text-muted truncate">{n.body ?? ''}</p>
                                    </div>
                                  </div>
                                  {!n.readAt && <span className="w-2 h-2 rounded-full bg-accent shrink-0" />}
                                </button>
                              ))
                            )}
                            <div className="pt-2 border-t border-white/10">
                              <Link
                                href="/notifications"
                                className="block w-full px-3 py-2.5 text-accent text-sm text-center transition-colors hover:bg-white/5"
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
                      <button
                        onClick={() => setCurrency(currency === 'LKR' ? 'USD' : 'LKR')}
                        className="text-muted relative p-2 transition-colors hover:bg-white/5 hover:text-white"
                        aria-label="Currency switcher"
                      >
                        {currency === 'LKR' ? 'Rs.' : 'approx $'}
                      </button>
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
              <Link
                href="/wishlist"
                onClick={() => setOpen(false)}
                className="text-muted block w-full py-3 text-left text-sm font-medium transition-colors hover:text-white"
              >
                Wishlist
              </Link>
              <button
                onClick={() => {
                  setOpen(false);
                  setCartOpen(true);
                }}
                className="text-muted block w-full py-3 text-left text-sm font-medium transition-colors hover:text-white"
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
                    'block w-full py-3 text-left text-sm font-medium transition-colors',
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

        {cartOpen && <CartDrawer />}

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
