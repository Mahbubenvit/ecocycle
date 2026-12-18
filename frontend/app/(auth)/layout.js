import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Leaf, Recycle, ShieldCheck, Truck } from 'lucide-react';
import Logo from '@/components/Logo';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function AuthLayout({ children }) {
  const s = await getServerSession();
  if (s?.user) redirect('/go');
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-secondary p-12 text-secondary-content lg:flex">
        <Recycle className="absolute -bottom-16 -right-16 text-white/5" size={380} />
        <Logo light />
        <div className="relative">
          <h2 className="font-display text-4xl font-semibold leading-tight text-white">Every kilogram you recycle counts.</h2>
          <ul className="mt-8 space-y-4 text-secondary-content/80">
            <li className="flex items-center gap-3"><Truck className="text-accent" size={20} /> Doorstep pickups, scheduled by you</li>
            <li className="flex items-center gap-3"><ShieldCheck className="text-accent" size={20} /> Verified, secure online payments</li>
            <li className="flex items-center gap-3"><Leaf className="text-accent" size={20} /> Transparent recycling reports</li>
          </ul>
        </div>
        <p className="relative text-xs text-secondary-content/50">© {new Date().getFullYear()} EcoCycle</p>
      </aside>
      <main className="flex flex-col px-4 py-8 sm:px-10">
        <div className="mb-8 flex items-center justify-between lg:hidden"><Logo /><Link href="/" className="text-sm font-semibold text-primary">Home</Link></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">{children}</div>
      </main>
    </div>
  );
}
