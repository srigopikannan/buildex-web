import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { BuildexApi } from '../services/api';
import type { User } from '../types/buildex';

function mapSupabaseUser(sbUser: SupabaseAuthUser): User {
  return {
    id: sbUser.id,
    email: sbUser.email || '',
    name:
      sbUser.user_metadata?.full_name ||
      sbUser.user_metadata?.name ||
      (sbUser.email ? sbUser.email.split('@')[0] : 'BUILDEX Creator'),
    role: 'creator',
    tier: 'starter',
    email_verified: sbUser.email_confirmed_at ? 1 : 0,
    hasPassword: (sbUser.app_metadata?.providers || []).includes('email'),
    created_at: sbUser.created_at
  };
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isSupabaseAuth: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    confirmPassword?: string
  ) => Promise<{ verificationEmailSent?: boolean; smtpConfigured?: boolean; needsEmailConfirm?: boolean }>;
  signInWithOAuth: (provider: 'google' | 'github') => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data } = await sb.auth.getSession();
        if (data.session?.user) {
          localStorage.setItem('buildex_token', data.session.access_token);
          setUser(mapSupabaseUser(data.session.user));
        } else {
          localStorage.removeItem('buildex_token');
          setUser(null);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
      return;
    }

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

    const sb = getSupabaseClient();
    if (!sb) return;

    const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        localStorage.setItem('buildex_token', session.access_token);
        setUser(mapSupabaseUser(session.user));
      } else {
        localStorage.removeItem('buildex_token');
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      if (data.session) {
        localStorage.setItem('buildex_token', data.session.access_token);
        setUser(mapSupabaseUser(data.session.user));
      }
      return;
    }

    const res = await BuildexApi.login(email, password);
    localStorage.setItem('buildex_token', res.token);
    setUser(res.user);
  };

  const register = async (name: string, email: string, password: string, confirmPassword?: string) => {
    if (confirmPassword !== undefined && password !== confirmPassword) {
      throw new Error('Password and Confirm Password do not match.');
    }

    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name, name },
          emailRedirectTo: `${window.location.origin}/dashboard`
        }
      });
      if (error) throw new Error(error.message);
      if (data.session) {
        localStorage.setItem('buildex_token', data.session.access_token);
        setUser(mapSupabaseUser(data.session.user));
      }
      return {
        verificationEmailSent: !data.session,
        smtpConfigured: true,
        needsEmailConfirm: !data.session
      };
    }

    const res = await BuildexApi.register(name, email, password, confirmPassword);
    localStorage.setItem('buildex_token', res.token);
    setUser(res.user);
    return {
      verificationEmailSent: res.verificationEmailSent,
      smtpConfigured: res.smtpConfigured
    };
  };

  const signInWithOAuth = async (provider: 'google' | 'github') => {
    const sb = getSupabaseClient();
    if (sb) {
      const { error } = await sb.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/dashboard`
        }
      });
      if (error) throw new Error(error.message);
      return;
    }
    window.location.href = `/api/auth/oauth/${provider}`;
  };

  const logout = async () => {
    const sb = getSupabaseClient();
    try {
      if (sb) {
        await sb.auth.signOut();
      } else {
        await BuildexApi.logout();
      }
    } finally {
      localStorage.removeItem('buildex_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isSupabaseAuth: isSupabaseConfigured,
        refreshUser,
        login,
        register,
        signInWithOAuth,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
