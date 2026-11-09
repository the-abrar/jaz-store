'use client';

import Image from 'next/image';
import Link from 'next/link';

export function Footer() {
  const footerLinks = [
    { name: 'Shop', href: '#' },
    { name: 'Categories', href: '#' },
    { name: 'Support', href: '#' },
    { name: 'Returns', href: '#' },
    { name: 'Privacy', href: '#' },
    { name: 'Terms', href: '#' },
  ];

  return (
    <footer className="bg-surface/50 mt-auto border-t border-white/5">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="mb-8 grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-5">
          <div className="col-span-2 md:col-span-1">
            <div className="mb-4 flex items-center gap-2">
              <Image
                src="/logo/logo.png"
                alt="JAz Store"
                width={32}
                height={32}
                className="h-8 w-8 rounded-xl border border-white/10 object-contain ring-1 ring-white/10"
              />
              <span className="from-accent via-accent/80 to-hover clip-text bg-gradient-to-r text-lg font-black tracking-tighter text-transparent">
                JAz Store
              </span>
            </div>
            <p className="text-muted mt-1 text-sm">
              Premium essentials for the modern buyer. Built with care.
            </p>
          </div>
          {footerLinks.map((link) => (
            <div key={link.name}>
              <Link
                href={link.href}
                className="text-muted text-sm transition-colors hover:text-white"
              >
                {link.name}
              </Link>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/5 pt-8 md:flex-row">
          <p className="text-muted text-sm">
            &copy; {new Date().getFullYear()} JAz Store. All rights reserved.
          </p>
          <div className="flex gap-4">
            {['Twitter', 'Instagram', 'Dribbble'].map((network) => (
              <a
                key={network}
                href="#"
                className="text-muted flex h-8 w-8 items-center justify-center rounded-full border border-white/10 transition-colors hover:text-white"
                aria-label={network}
              >
                {network[0]}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
