'use client';

import { usePathname } from 'next/navigation';
import AppSidebar from '../../components/layout/AppSidebar';
import { AuthGuard } from '../../components/auth/AuthGuard';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/admin/login';

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <AuthGuard role="admin"><div className="min-h-screen flex bg-slate-100 dark:bg-slate-950">
      <AppSidebar role="admin" />
      <div className="flex-1 lg:pr-72 w-full max-w-[100vw] transition-all duration-300">
        <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
          {children}
        </main>
      </div>
    </div></AuthGuard>
  );
}
