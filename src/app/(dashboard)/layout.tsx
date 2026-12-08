'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/hooks/useAuth';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [isLoading, isAuthenticated, pathname, router]);

  if (!isAuthenticated) return <main className="center muted">Loading…</main>;

  return (
    <>
      <header className="topbar">
        <div className="row">
          <Logo />
          <Link href="/forms" className="navlink">
            Forms
          </Link>
          <Link href="/account" className="navlink">
            Account
          </Link>
        </div>
        <div className="row">
          <span className="muted small">{user?.email}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => logout.mutate()} disabled={logout.isPending}>
            Log out
          </button>
        </div>
      </header>
      <main className="container">{children}</main>
    </>
  );
}
