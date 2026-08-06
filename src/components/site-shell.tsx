import Link from 'next/link';
import type { ReactNode } from 'react';

const nav = [
  { href: '/', label: 'Home' },
  { href: '/dashboard', label: 'Official' },
  { href: '/admin', label: 'Admin' },
];

export function SiteHeader({ active }: { active?: string }) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-[#030712]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12 2L4 7v10l8 5 8-5V7l-8-5z"
                stroke="#022c22"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path d="M12 12l8-5M12 12L4 7M12 12v10" stroke="#022c22" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">Paper-Trail</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Protocol</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full px-4 py-2 text-sm transition ${
                active === item.href
                  ? 'bg-white/10 text-white'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link href="/dashboard" className="btn-primary hidden text-xs md:inline-flex">
          Enter Console
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/5 py-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-zinc-500 md:flex-row">
        <p>© {new Date().getFullYear()} Paper-Trail Protocol</p>
        <div className="flex gap-6">
          <Link href="/dashboard" className="hover:text-zinc-300">
            Official
          </Link>
          <Link href="/admin" className="hover:text-zinc-300">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function PageShell({
  children,
  active,
}: {
  children: ReactNode;
  active?: string;
}) {
  return (
    <div className="mesh-bg min-h-screen">
      <div className="pointer-events-none fixed inset-0 grid-overlay" />
      <SiteHeader active={active} />
      <main className="relative">{children}</main>
      <SiteFooter />
    </div>
  );
}

export function AppShell({
  children,
  title,
  subtitle,
  active,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
  active?: string;
}) {
  return (
    <div className="mesh-bg min-h-screen">
      <div className="pointer-events-none fixed inset-0 grid-overlay" />
      <SiteHeader active={active} />
      <main className="relative mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-zinc-400">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
