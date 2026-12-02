'use client';

import {
  FilePlus,
  FileText,
  LayoutDashboard,
  ListChecks,
  type LucideIcon,
  Menu,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { useSessionUser } from '@/features/auth/session-context';
import type { Role } from '@/features/auth/session';
import { cn } from '@/lib/cn';
import { initials } from '@/lib/format';
import { Brand } from './brand';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
}

const NAVIGATION: Record<Role, { section: string; items: NavItem[] }> = {
  USER: {
    section: 'Workspace',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, isActive: (p) => p === '/dashboard' },
      {
        href: '/requests',
        label: 'My requests',
        icon: FileText,
        isActive: (p) => p === '/requests' || /^\/requests\/\d+/.test(p),
      },
      { href: '/requests/new', label: 'New request', icon: FilePlus, isActive: (p) => p === '/requests/new' },
    ],
  },
  ADMIN: {
    section: 'Administration',
    items: [
      { href: '/admin', label: 'Overview', icon: LayoutDashboard, isActive: (p) => p === '/admin' },
      {
        href: '/admin/requests',
        label: 'Manage requests',
        icon: ListChecks,
        isActive: (p) => p.startsWith('/admin/requests'),
      },
    ],
  },
};

/** Dashboard layout: sidebar (gradient 4) + header + main content. */
export function AppShell({ children }: { children: ReactNode }) {
  const user = useSessionUser();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigation = NAVIGATION[user.role];
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <div className="min-h-dvh lg:flex">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-surface px-4 py-2 font-semibold text-brand-crimson focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>

      {/* Mobile overlay */}
      <div
        className={cn(
          'fixed inset-0 z-30 bg-brand-deep-burgundy/40 backdrop-blur-sm transition-opacity lg:hidden',
          isMenuOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={closeMenu}
        aria-hidden="true"
      />

      <aside
        id="app-sidebar"
        aria-label="Sidebar"
        onKeyDown={(event) => event.key === 'Escape' && closeMenu()}
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-brand-gradient-4 text-white transition-transform duration-200',
          'lg:visible lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0',
          isMenuOpen ? 'visible translate-x-0' : 'invisible -translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-8">
          <Link href={navigation.items[0]?.href ?? '/'} onClick={closeMenu} className="rounded-md">
            <Brand tone="light" />
          </Link>
          <button
            type="button"
            onClick={closeMenu}
            className="rounded-md p-2 text-white/80 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 px-4">
          <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-brand-pink uppercase">
            {navigation.section}
          </p>
          <ul className="space-y-1">
            {navigation.items.map(({ href, label, icon: Icon, isActive }) => {
              const active = isActive(pathname);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={closeMenu}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium',
                      active
                        ? 'bg-selected text-brand-burgundy shadow-sm'
                        : 'text-white/80 hover:bg-white/10 hover:text-white',
                    )}
                  >
                    <Icon className="size-[18px]" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="m-4 rounded-lg border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-3">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-gradient-1 text-sm font-bold text-brand-burgundy"
              aria-hidden="true"
            >
              {initials(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-white/70">{user.email}</p>
            </div>
          </div>
          <LogoutButton className="mt-3 w-full justify-center bg-white/10 text-white hover:bg-white/20" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            className="rounded-md p-2 text-ink-muted hover:bg-primary-soft hover:text-brand-burgundy lg:hidden"
            aria-label="Open navigation"
            aria-controls="app-sidebar"
            aria-expanded={isMenuOpen}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <span className="lg:hidden">
            <Brand />
          </span>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden rounded-full border border-line bg-canvas px-3 py-1 text-xs font-medium text-ink-subtle sm:inline">
              Local training environment
            </span>
            <span
              className={cn(
                'rounded-full px-3 py-1 text-xs font-semibold',
                user.role === 'ADMIN' ? 'bg-brand-burgundy text-white' : 'bg-selected text-brand-burgundy',
              )}
            >
              {user.role === 'ADMIN' ? 'Admin' : 'User'}
            </span>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
