'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

interface User {
  username: string;
  email: string;
  full_name: string;
  role: 'admin' | 'merchant';
  merchant_key?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (username: string, password: string, expectedRole?: 'merchant' | 'admin') => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('zp_token');
      const storedUser = localStorage.getItem('zp_user');
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } else {
        const defaultUser: User = {
          username: 'M145',
          email: 'merchant@zarinpal.com',
          full_name: 'فروشگاه پذیرنده M145',
          role: 'merchant',
          merchant_key: 'M145',
        };
        setUser(defaultUser);
        localStorage.setItem('zp_user', JSON.stringify(defaultUser));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (username: string, password: string, expectedRole?: 'merchant' | 'admin') => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password,
          expected_role: expectedRole,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        return { success: false, error: data.detail || 'نام کاربری یا کلمه عبور اشتباه است.' };
      }

      const data = await res.json();
      const userData: User = {
        username: data.username,
        email: data.username.includes('@') ? data.username : `${data.username}@zarinpal.com`,
        full_name: data.full_name,
        role: data.role as 'admin' | 'merchant',
        merchant_key: data.merchant_key || 'M145',
      };

      setToken(data.access_token);
      setUser(userData);
      localStorage.setItem('zp_token', data.access_token);
      localStorage.setItem('zp_user', JSON.stringify(userData));

      if (userData.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/');
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: 'عدم برقراری ارتباط با سرور احراز هویت' };
    }
  };

  const logout = () => {
    const wasAdmin = user?.role === 'admin';
    setUser(null);
    setToken(null);
    localStorage.removeItem('zp_token');
    localStorage.removeItem('zp_user');
    if (wasAdmin) {
      router.push('/admin/login');
    } else {
      router.push('/login');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        logout,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
