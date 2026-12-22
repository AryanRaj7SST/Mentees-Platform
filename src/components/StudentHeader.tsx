'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from './ThemeToggle';

export function StudentHeader({
  children,
  guest = false,
  admin = false,
}: {
  children?: React.ReactNode;
  guest?: boolean;
  admin?: boolean;
}) {
  const pathname = usePathname();
  const nav: [string, string][] = [
    ['/home', 'Home'],
    ['/practice', 'Practice'],
    ['/dashboard', 'Exams'],
  ];
  if (!guest) nav.push(['/exams', 'My results']);
  if (admin) nav.push(['/admin', 'Admin']);
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-4 px-4 sm:px-8 lg:gap-x-8">
        <Link
          href="/home"
          className="flex h-14 items-center gap-4"
          aria-label="Scaler Coding Assessment home"
        >
          <span className="flex h-10 w-24 items-center overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/scaler-logo.png" alt="Scaler" className="w-full" />
          </span>
          <span className="hidden border-l border-slate-200 pl-4 text-sm font-semibold text-slate-900 xl:block">
            Coding Assessment
          </span>
        </Link>
        <nav
          aria-label="Main"
          className="order-last flex w-full gap-5 overflow-x-auto text-sm sm:gap-6 md:order-none md:w-auto"
        >
          {nav.map(([url, label]) => {
            const active = pathname === url || pathname.startsWith(url + '/');
            return (
              <Link
                key={url}
                href={url}
                aria-current={active ? 'page' : undefined}
                className={`flex h-11 shrink-0 items-center border-b-2 font-medium transition-colors md:h-16 ${active ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {guest && <span className="text-sm text-slate-500">Local guest</span>}
          <ThemeToggle />
          {children}
        </div>
      </div>
    </header>
  );
}
