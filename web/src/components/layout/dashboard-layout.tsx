'use client';

import React from 'react';

import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/lib/auth-provider';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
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
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { add } = useToast();

  const navItems = userRole === 'ADMIN' ? adminNavItems : sellerNavItems;

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="bg-background flex min-h-screen flex-col">
      {/* Mobile drawer overlay */}
      <AnimatePresence>
        {mobileDrawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
            onClick={() => setMobileDrawer(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={cn(
          'glass shadow-card fixed bottom-0 left-0 top-16 z-50 flex w-64 flex-col border-r border-white/10 transition-all duration-300',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
          'md:shadow-card md:static md:relative md:w-64 md:translate-x-0 md:border-0 md:shadow-none',
        )}
      >
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <div className="bg-accent flex h-8 w-8 items-center justify-center rounded-xl">
              <span className="text-text text-xs font-black">J</span>
            </div>
            <span className="text-text from-accent via-accent/80 to-hover clip-text bg-gradient-to-r font-black tracking-tighter text-transparent">
              {userRole === 'ADMIN' ? 'Admin Panel' : 'Seller Dashboard'}
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="text-muted rounded-md p-1.5 transition-colors hover:bg-white/5 hover:text-white md:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-accent shadow-accent text-white'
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
          <Button onClick={handleLogout} variant="outline" className="w-full text-sm" size="sm">
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </aside>

      {/* Mobile drawer header */}
      <div className="glass fixed left-0 right-0 top-16 z-40 flex items-center justify-between border-b border-white/10 p-3 md:hidden">
        <button
          onClick={() => setMobileDrawer(true)}
          className="text-muted rounded-md p-1.5 transition-colors hover:bg-white/5 hover:text-white"
          aria-label="Open menu"
        >
          <Menu size={20} strokeWidth={2.5} />
        </button>
        <div className="flex items-center gap-2">
          <div className="bg-accent flex h-7 w-7 items-center justify-center rounded-xl">
            <span className="text-text text-xs font-black">J</span>
          </div>
          <span className="text-text hidden text-sm font-semibold sm:inline">
            {userRole === 'ADMIN' ? 'Admin Panel' : 'Seller Dashboard'}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-md p-1.5 text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
          aria-label="Sign out"
        >
          <LogOut size={20} strokeWidth={2.5} />
        </button>
      </div>

      {/* Main content */}
      <main
        className={cn(
          'flex-1 p-6 sm:p-8 lg:p-12',
          sidebarOpen || typeof window === 'undefined' ? 'md:ml-64' : 'md:ml-0',
          'transition-all duration-300',
        )}
      >
        {children}
      </main>
    </div>
  );
}
