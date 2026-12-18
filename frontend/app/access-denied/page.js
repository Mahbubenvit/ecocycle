import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import ErrorShell from '@/components/ErrorShell';
import { getServerSession, ROLE_HOME } from '@/lib/session';

export const metadata = { title: 'Access denied' };

export default async function AccessDenied() {
  const s = await getServerSession();
  const home = s?.user ? ROLE_HOME[s.user.role || 'customer'] : '/login';
  return (
    <ErrorShell
      code="403"
      icon={ShieldAlert}
      title="Access denied"
      text="Your account type doesn’t have permission to view this area. Head back to your own dashboard."
      actions={
        <>
          <Link href={home} className="btn-eco">{s?.user ? 'Go to my dashboard' : 'Login'}</Link>
          <Link href="/" className="btn-eco-outline">Back to home</Link>
        </>
      }
    />
  );
}
