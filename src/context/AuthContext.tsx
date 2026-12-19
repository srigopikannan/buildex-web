import React, { createContext, useContext, useEffect, useState } from 'react';
import { BuildexApi } from '../services/api';
import type { User } from '../types/buildex';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    confirmPassword?: string
  ) => Promise<{ verificationEmailSent?: boolean; smtpConfigured?: boolean }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await BuildexApi.getMe();
      setUser(res.user);
      if (!res.user) {
        localStorage.removeItem('buildex_token');
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await BuildexApi.login(email, password);
    localStorage.setItem('buildex_token', res.token);
    setUser(res.user);
  };

  const register = async (name: string, email: string, password: string, confirmPassword?: string) => {
    const res = await BuildexApi.register(name, email, password, confirmPassword);
    localStorage.setItem('buildex_token', res.token);
    setUser(res.user);
    return {
      verificationEmailSent: res.verificationEmailSent,
      smtpConfigured: res.smtpConfigured
    };
  };

  const logout = async () => {
    try {
      await BuildexApi.logout();
    } finally {
      localStorage.removeItem('buildex_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
