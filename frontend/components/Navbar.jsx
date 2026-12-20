'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, LogOut, Menu, User, X, ChevronDown } from 'lucide-react';
import Logo from './Logo';
import { signOut, useSession } from '@/lib/auth-client';
import ThemeToggle from './ThemeToggle';

const links = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/services', label: 'Services' },
  { href: '/waste-categories', label: 'Categories' },
];
const HOME = { customer: '/dashboard', operator: '/operator/dashboard', admin: '/admin/dashboard' };
const PROFILE = { customer: '/dashboard/profile', operator: '/operator/profile', admin: '/admin/profile' };

export function Avatar({ user, size = 36 }) {
  const initials = (user?.name || '?').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();
  return user?.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={user.image} alt={user.name} width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="grid place-items-center rounded-full bg-primary text-primary-content text-sm font-bold" style={{ width: size, height: size }}>
      {initials}
    </span>
  );
}

export function ProfileMenu({ user, align = 'end' }) {
  const role = user.role || 'customer';
  async function logout() {
    await signOut();
    // full page load: drops the cached JWT and all fetched data of this user
    window.location.assign('/');
  }
  return (
    <div className={`dropdown dropdown-${align}`}>
      <button tabIndex={0} className="flex items-center gap-2 rounded-full border border-base-300 bg-base-100 py-1 pl-1 pr-3 hover:bg-base-200" aria-label="Open profile menu">
        <Avatar user={user} />
        <span className="hidden max-w-[110px] truncate text-sm font-semibold sm:block">{user.name?.split(' ')[0]}</span>
        <ChevronDown size={14} className="opacity-60" />
      </button>
      <ul tabIndex={0} className="dropdown-content menu z-50 mt-2 w-64 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-xl">
        <li className="menu-title px-3 pb-1">
          <span className="block truncate font-bold text-base-content">{user.name}</span>
          <span className="block truncate text-xs font-normal">{user.email}</span>
          <span className="badge badge-primary badge-sm mt-1 capitalize">{role}</span>
        </li>
        <li><Link href={PROFILE[role]}><User size={16} /> Profile</Link></li>
        <li><Link href={HOME[role]}><LayoutDashboard size={16} /> Dashboard</Link></li>
        <li><button onClick={logout} className="text-error"><LogOut size={16} /> Logout</button></li>
      </ul>
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const { data, isPending } = useSession();
  const user = data?.user;
  const [open, setOpen] = useState(false);
  const active = (h) => (h === '/' ? pathname === '/' : pathname.startsWith(h));

  return (
    <header className="sticky top-0 z-40 border-b border-base-300/70 bg-base-100/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${active(l.href) ? 'bg-primary/10 text-primary' : 'text-base-content/70 hover:bg-base-200'}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {isPending ? (
            <div className="skeleton h-9 w-32 rounded-full" />
          ) : user ? (
            <>
              <Link href={HOME[user.role || 'customer']} className="btn btn-sm btn-ghost hidden rounded-full sm:inline-flex">
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <ProfileMenu user={user} />
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-sm btn-ghost rounded-full px-2.5 sm:px-3">Login</Link>
              <Link href="/register" className="btn btn-sm btn-primary rounded-full px-3 sm:px-4">Register</Link>
            </>
          )}
          <button className="btn btn-square btn-ghost btn-sm lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-base-300 bg-base-100 px-4 py-3 lg:hidden" aria-label="Mobile">
          <ul className="flex flex-col gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link onClick={() => setOpen(false)} href={l.href} className={`block rounded-xl px-4 py-2.5 text-sm font-semibold ${active(l.href) ? 'bg-primary/10 text-primary' : ''}`}>
                  {l.label}
                </Link>
              </li>
            ))}
            {user && (
              <li>
                <Link onClick={() => setOpen(false)} href={HOME[user.role || 'customer']} className="block rounded-xl px-4 py-2.5 text-sm font-semibold">Dashboard</Link>
              </li>
            )}
          </ul>
        </nav>
      )}
    </header>
  );
}
