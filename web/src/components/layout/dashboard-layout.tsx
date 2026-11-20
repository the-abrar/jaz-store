'use client';

import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/lib/auth-provider';
import { useCart } from '@/lib/cart-context';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  CreditCard as CreditCardIcon,
  Edit,
  Eye,
  EyeOff,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  ShoppingCart,
  Trash2,
  Users,
  X,
} from 'lucide-react';

const sellerNavItems = [
  { name: 'Overview', href: '/seller/overview', icon: LayoutDashboard },
  { name: 'Products', href: '/seller/products', icon: ShoppingCart },
  { name: 'Orders', href: '/seller/orders', icon: FileText },
  { name: 'Earnings', href: '/seller/earnings', icon: CreditCard },
  { name: 'Store Settings', href: '/seller/settings', icon: Settings },
];

const adminNavItems = [
  { name: 'Overview', href: '/admin/overview', icon: LayoutDashboard },
  { name: 'Users', href: '/admin/users', icon: Users },
  { name: 'Sellers', href: '/admin/sellers', icon: Shield },
  { name: 'Products', href: '/admin/products', icon: ShoppingCart },
  { name: 'Categories', href: '/admin/categories', icon: Award },
  { name: 'Orders', href: '/admin/orders', icon: FileText },
  { name: 'Coupons', href: '/admin/coupons', icon: BarChart3 },
  { name: 'Refunds', href: '/admin/refunds', icon: RefreshCw },
  { name: 'Reports', href: '/admin/reports', icon: BarChart3 },
  { name: 'Audit Log', href: '/admin/audit-log', icon: LogOut },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
  userRole: string;
}

export function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  const [mobileDrawer, setMobileDrawer] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { clear: clearCart } = useCart();

  const navItems = userRole === 'ADMIN' ? adminNavItems : sellerNavItems;

  const handleLogout = async () => {
    setMobileDrawer(false);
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
    await router.push('/login');
  };

  const getInitials = (name?: string) => {
    if (!name) return '??';
    const parts = name.split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="bg-background flex h-screen overflow-hidden">
      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileDrawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileDrawer(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
              className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-[#0A0E1A] lg:hidden"
            >
              <div className="flex h-16 items-center justify-between px-6">
                <div className="flex items-center gap-2">
                  <div className="bg-accent flex h-8 w-8 items-center justify-center rounded-xl">
                    <span className="text-text text-xs font-black">J</span>
                  </div>
                  <span className="text-gradient font-black tracking-tighter">
                    {userRole === 'ADMIN' ? 'Admin Panel' : 'Seller Dashboard'}
                  </span>
                </div>
                <button
                  onClick={() => setMobileDrawer(false)}
                  className="text-muted rounded-md p-1.5 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <nav className="flex-1 space-y-1 p-4">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileDrawer(false)}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                        isActive
                          ? 'bg-accent/10 text-accent font-semibold'
                          : 'text-muted hover:bg-white/5 hover:text-white',
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-white/10 p-4">
                <div className="mb-4 flex items-center gap-3 rounded-lg bg-white/5 p-3">
                  <div className="bg-accent flex h-10 w-10 items-center justify-center rounded-full font-bold text-white">
                    {getInitials(user?.name)}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-text truncate text-sm font-medium">
                      {user?.name || 'Loading...'}
                    </p>
                    <p className="text-muted truncate text-xs">{userRole}</p>
                  </div>
                </div>
                <Button
                  onClick={handleLogout}
                  variant="ghost"
                  className="text-muted w-full justify-start text-sm hover:text-red-400"
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </Button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 flex-col border-r border-white/10 bg-[#0A0E1A] lg:flex">
        <div className="flex h-16 items-center px-6">
          <div className="flex items-center gap-2">
            <div className="bg-accent flex h-8 w-8 items-center justify-center rounded-xl">
              <span className="text-text text-xs font-black">J</span>
            </div>
            <span className="text-gradient font-black tracking-tighter">
              {userRole === 'ADMIN' ? 'Admin Panel' : 'Seller Dashboard'}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-accent/10 text-accent font-semibold'
                    : 'text-muted hover:bg-white/5 hover:text-white',
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-lg bg-white/5 p-3">
            <div className="bg-accent flex h-10 w-10 items-center justify-center rounded-full font-bold text-white">
              {getInitials(user?.name)}
            </div>
            <div className="overflow-hidden">
              <p className="text-text truncate text-sm font-medium">{user?.name || 'Loading...'}</p>
              <p className="text-muted truncate text-xs">{userRole}</p>
            </div>
          </div>
          <Button
            onClick={handleLogout}
            variant="ghost"
            className="text-muted w-full justify-start text-sm hover:text-red-400"
            disabled={signingOut}
          >
            {signingOut ? (
              'Signing out...'
            ) : (
              <>
                <LogOut className="mr-2 h-4 w-4" /> Sign out
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-y-auto">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#0A0E1A]/80 px-6 backdrop-blur-sm">
          <button
            onClick={() => setMobileDrawer(true)}
            className="text-muted rounded-md p-1.5 transition-colors hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={20} strokeWidth={2.5} />
          </button>
          <div /> {/* Spacer */}
          <div className="flex items-center gap-4">
            <span className="text-text text-sm font-medium">{user?.name}</span>
          </div>
        </header>

        <main className="flex-1 p-6 md:p-10">{children}</main>
      </div>
    </div>
  );
}
