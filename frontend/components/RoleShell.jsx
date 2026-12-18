'use client';
import { BarChart3, ClipboardList, CreditCard, FolderTree, LayoutDashboard, MapPin, PackagePlus, Recycle, User, Users, Inbox } from 'lucide-react';
import DashboardShell from './DashboardShell';

const NAV = {
  customer: [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
    { href: '/dashboard/request-pickup', label: 'Request Pickup', icon: PackagePlus },
    { href: '/dashboard/requests', label: 'My Requests', icon: ClipboardList },
    { href: '/dashboard/payments', label: 'Payment History', icon: CreditCard },
    { href: '/dashboard/profile', label: 'Profile', icon: User },
  ],
  operator: [
    { href: '/operator/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
    { href: '/operator/requests', label: 'Assigned Requests', icon: ClipboardList },
    { href: '/operator/recycling', label: 'Sorting & Recycling', icon: Recycle },
    { href: '/operator/profile', label: 'Profile', icon: User },
  ],
  admin: [
    { href: '/admin/dashboard', label: 'Overview', icon: BarChart3, exact: true },
    { href: '/admin/requests', label: 'Collection Requests', icon: Inbox },
    { href: '/admin/categories', label: 'Waste Categories', icon: FolderTree },
    { href: '/admin/operators', label: 'Operators', icon: Users },
    { href: '/admin/areas', label: 'Collection Areas', icon: MapPin },
    { href: '/admin/profile', label: 'Profile', icon: User },
  ],
};

export default function RoleShell({ role, children }) {
  return <DashboardShell role={role} nav={NAV[role]}>{children}</DashboardShell>;
}
