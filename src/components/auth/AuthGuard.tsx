'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from '../ui/LoadingSpinner';

export function AuthGuard({ role, children }: { role: 'merchant' | 'admin'; children: React.ReactNode }) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace(role === 'admin' ? '/admin/login' : '/login');
    } else if (user?.role !== role) {
      router.replace(user?.role === 'admin' ? '/admin' : '/');
    }
  }, [isLoading, isAuthenticated, role, router, user?.role]);

  if (isLoading || !isAuthenticated || user?.role !== role) {
    return <div className="min-h-screen grid place-items-center"><LoadingSpinner text="در حال بررسی دسترسی امن..." /></div>;
  }
  return <>{children}</>;
}
