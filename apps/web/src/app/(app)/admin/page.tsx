import type { Metadata } from 'next';
import { AdminDashboard } from '@/features/dashboard/components/admin-dashboard';

export const metadata: Metadata = { title: 'Admin overview' };

export default function AdminDashboardPage() {
  return <AdminDashboard />;
}
