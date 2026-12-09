import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../../components/admin/admin.css';

export const metadata: Metadata = {
  title: 'Team sign in',
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children;
}
