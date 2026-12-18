import RoleShell from '@/components/RoleShell';
import { requireRole } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function Layout({ children }) {
  await requireRole('admin', '/admin');
  return <RoleShell role="admin">{children}</RoleShell>;
}
