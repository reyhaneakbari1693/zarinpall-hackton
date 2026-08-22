'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../lib/api';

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
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const storedToken = localStorage.getItem('zp_token');
        if (storedToken) {
          const response = await apiFetch('/api/auth/me', { headers: { Authorization: `Bearer ${storedToken}` } });
          if (!response.ok) throw new Error('نشست منقضی شده است');
          const verifiedUser = await response.json();
          setToken(storedToken);
          setUser(verifiedUser);
          localStorage.setItem('zp_user', JSON.stringify(verifiedUser));
        } else {
          localStorage.removeItem('zp_user');
        }
      } catch (e) {
        localStorage.removeItem('zp_token');
        localStorage.removeItem('zp_user');
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    restoreSession();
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
        email: data.email,
        full_name: data.full_name,
        role: data.role as 'admin' | 'merchant',
        merchant_key: data.merchant_key || undefined,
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
