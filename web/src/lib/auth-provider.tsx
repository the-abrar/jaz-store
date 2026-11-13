'use client';

import { useToast } from '@/components/ui/toast';
import { apiClient } from '@/lib/api';
import { AuthContextType, AuthUser, getStoredToken, setStoredToken } from '@/lib/auth';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(getStoredToken());
  const [isLoading, setIsLoading] = useState(true);
  const { add } = useToast();

  useEffect(() => {
    let mounted = true;
    if (!accessToken) {
      setIsLoading(false);
      return;
    }
    apiClient
      .get('/auth/me')
      .then((res) => {
        if (mounted) setUser(res?.user ?? null);
      })
      .catch(() => {
        if (mounted) setStoredToken(null);
        if (mounted) setAccessToken(null);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [accessToken]);

  const login = useCallback((token: string, userData: AuthUser) => {
    setStoredToken(token);
    setAccessToken(token);
    setUser(userData);
  }, []);

  const register = useCallback(
    (token: string, userData: AuthUser) => {
      login(token, userData);
    },
    [login],
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      /* ignore */
    }
    setStoredToken(null);
    setAccessToken(null);
    setUser(null);

    // Clear cart context by forcing a refresh
    window.dispatchEvent(new CustomEvent('cart-cleared'));

    add({ title: 'Signed out', variant: 'default' });

    // Redirect based on current path
    const currentPath = window.location.pathname;
    if (currentPath.startsWith('/seller') || currentPath.startsWith('/admin')) {
      window.location.href = '/login';
    } else {
      window.location.href = '/';
    }
  }, [add]);

  const request = useCallback(
    async (input: string, init: RequestInit = {}): Promise<any> => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(Object.fromEntries(
          Object.entries(init.headers || {}).filter(([, v]) => v !== undefined),
        ) as Record<string, string>),
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      let response = await fetch(`${API_URL}${input}`, {
        ...init,
        headers,
        credentials: 'include',
      });

      if (response.status === 401 && accessToken) {
        const refresh = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        if (refresh.ok) {
          const refreshed = await refresh.json();
          const newToken = refreshed.accessToken;
          setStoredToken(newToken);
          setAccessToken(newToken);
          setUser(refreshed.user);
          headers.Authorization = `Bearer ${newToken}`;
          response = await fetch(`${API_URL}${input}`, {
            ...init,
            headers,
            credentials: 'include',
          });
        } else {
          logout();
          throw new Error('Session expired, please sign in again');
        }
      }

      const body = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) {
        const err: any = new Error(body?.message || `Request failed: ${response.status}`);
        err.status = response.status;
        err.data = body;
        throw err;
      }
      return body;
    },
    [accessToken, logout],
  );

  const value: AuthContextType = {
    user,
    accessToken,
    isLoading,
    login,
    register,
    logout,
    setUser: setUser,
    request,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      user: null,
      accessToken: null,
      isLoading: false,
      login: () => {},
      register: () => {},
      logout: async () => {},
      setUser: () => {},
      request: async () => null,
    };
  }
  return ctx;
}
