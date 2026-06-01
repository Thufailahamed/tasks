'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { API_URL } from '../lib/config';

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  mustResetPassword: boolean;
  isActive?: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUserContext: (updates: Partial<User>) => void;
  apiFetch: (endpoint: string, options?: RequestInit) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('tms_token');
      const storedUser = localStorage.getItem('tms_user');

      if (storedToken && storedUser) {
        setToken(storedToken);
        const parsedUser = JSON.parse(storedUser) as User;
        setUser(parsedUser);
        
        // Validate token with backend
        try {
          const res = await fetch(`${API_URL}/auth/me`, {
            headers: {
              'Authorization': `Bearer ${storedToken}`
            }
          });

          if (res.ok) {
            const data = await res.json();
            setUser(data.user);
            localStorage.setItem('tms_user', JSON.stringify(data.user));
          } else {
            // Token invalid or expired
            handleLogout();
          }
        } catch (error) {
          console.error('Failed to validate session token:', error);
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  // Enforce Route Protection
  useEffect(() => {
    if (loading) return;

    const publicRoutes = ['/login'];
    const isPublicRoute = publicRoutes.includes(pathname);

    if (!token && !isPublicRoute) {
      router.push('/login');
    } else if (token) {
      if (user?.mustResetPassword && pathname !== '/reset-password') {
        router.push('/reset-password');
      } else if (!user?.mustResetPassword && pathname === '/reset-password') {
        router.push('/dashboard');
      } else if (isPublicRoute) {
        router.push('/dashboard');
      }
    }
  }, [token, user, pathname, loading]);

  const handleLogin = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('tms_token', newToken);
    localStorage.setItem('tms_user', JSON.stringify(newUser));
    
    if (newUser.mustResetPassword) {
      router.push('/reset-password');
    } else {
      router.push('/dashboard');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('tms_token');
    localStorage.removeItem('tms_user');
    router.push('/login');
  };

  const updateUserContext = (updates: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    setUser(updated);
    localStorage.setItem('tms_user', JSON.stringify(updated));
  };

  // Central helper for sending authenticated requests
  const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
    const headers = new Headers(options.headers || {});
    
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    
    if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers
    });

    if (res.status === 401) {
      handleLogout();
      throw new Error('Session expired. Please log in again.');
    }

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login: handleLogin,
        logout: handleLogout,
        updateUserContext,
        apiFetch
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
