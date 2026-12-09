import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminShell } from '../../components/admin/shell';
import '../../components/admin/admin.css';

export const metadata: Metadata = {
  title: { default: 'Solar operations', template: '%s | Solar operations' },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
