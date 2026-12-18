import { redirect } from 'next/navigation';
import { getServerSession, ROLE_HOME } from '@/lib/session';

export const dynamic = 'force-dynamic';

const PREFIX = { customer: '/dashboard', operator: '/operator', admin: '/admin' };

/** Post-login router: sends each role to its own dashboard. */
export default async function Go({ searchParams }) {
  const s = await getServerSession();
  if (!s?.user) redirect('/login');
  const role = s.user.role || 'customer';
  const { next } = await searchParams;
  if (typeof next === 'string' && next.startsWith(PREFIX[role]) && !next.startsWith('//')) redirect(next);
  redirect(ROLE_HOME[role]);
}
