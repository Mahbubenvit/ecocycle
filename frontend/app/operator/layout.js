import RoleShell from '@/components/RoleShell';
import { requireRole } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function Layout({ children }) {
  await requireRole('operator', '/operator');
  return <RoleShell role="operator">{children}</RoleShell>;
}
