import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from './auth';

export const ROLE_HOME = { customer: '/dashboard', operator: '/operator/dashboard', admin: '/admin/dashboard' };

export async function getServerSession() {
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch {
    return null;
  }
}

/** Guard used by the three dashboard layouts. */
export async function requireRole(role, nextPath) {
  const session = await getServerSession();
  if (!session?.user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  if (session.user.isActive === false) redirect('/unauthorized');
  if ((session.user.role || 'customer') !== role) redirect('/access-denied');
  return session;
}
