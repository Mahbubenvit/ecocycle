'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import Logo from './Logo';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';
import { ProfileMenu } from './Navbar';
import { useSession } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

const ROLE_LABEL = { customer: 'Customer', operator: 'Operator', admin: 'Administrator' };

export default function DashboardShell({ role, nav, children }) {
  const pathname = usePathname();
  const { data } = useSession();
  const user = data?.user;
  const isActive = (item) => (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <div className="drawer lg:drawer-open">
      <input id="dash-drawer" type="checkbox" className="drawer-toggle" />
      <div className="drawer-content flex min-h-screen min-w-0 flex-col bg-base-200/60">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-base-300 bg-base-100/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2">
            <label htmlFor="dash-drawer" className="btn btn-ghost btn-square lg:hidden" aria-label="Open sidebar"><Menu size={20} /></label>
            <span className="badge badge-primary badge-outline hidden sm:inline-flex">{ROLE_LABEL[role]} panel</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/" className="btn btn-ghost btn-sm hidden rounded-full sm:inline-flex">View site</Link>
            <ThemeToggle />
            <NotificationBell />
            {user && <ProfileMenu user={user} />}
          </div>
        </header>
        <main className="w-full min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
      <div className="drawer-side z-40">
        <label htmlFor="dash-drawer" aria-label="Close sidebar" className="drawer-overlay" />
        <aside className="flex min-h-full w-72 flex-col bg-secondary p-4 text-secondary-content">
          <div className="mb-6 px-2 pt-1"><Logo light /></div>
          <ul className="flex flex-1 flex-col gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => { const el = document.getElementById('dash-drawer'); if (el) el.checked = false; }}
                  className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition', isActive(item) ? 'bg-accent text-accent-content shadow' : 'text-secondary-content/80 hover:bg-white/10')}
                >
                  <item.icon size={18} /> {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="px-2 pt-6 text-xs text-secondary-content/50">© {new Date().getFullYear()} EcoCycle</p>
        </aside>
      </div>
    </div>
  );
}
