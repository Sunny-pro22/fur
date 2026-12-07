import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { fetchAdminProfile } from '../lib/api';
import type { AdminUser } from '../types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  adminProfile: AdminUser | null;
  isAdmin: boolean;
  loading: boolean;
  authError: string | null;
  authSchemaMissing: boolean;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  adminProfile: null,
  isAdmin: false,
  loading: true,
  authError: null,
  authSchemaMissing: false,
  signOut: async () => {},
  refreshAuth: async () => false,
});

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSchemaMissing, setAuthSchemaMissing] = useState<boolean>(false);

  const loadAdminStatus = useCallback(async (activeSession: Session | null): Promise<boolean> => {
    if (!activeSession?.user) {
      setAdminProfile(null);
      setAuthError(null);
      setAuthSchemaMissing(false);
      return false;
    }

    try {
      const { profile, schemaMissing } = await fetchAdminProfile(activeSession.user.id);
      setAdminProfile(profile);
      setAuthSchemaMissing(schemaMissing);
      if (schemaMissing) {
        setAuthError(null);
        return false;
      }
      if (!profile) {
        setAuthError(
          'This account is signed in, but it is not registered as an active administrator in public.admin_users.'
        );
        return false;
      }
      setAuthError(null);
      return true;
    } catch (err) {
      setAdminProfile(null);
      setAuthSchemaMissing(false);
      setAuthError(err instanceof Error ? err.message : 'Unable to verify administrator access.');
      return false;
    }
  }, []);

  const refreshAuth = useCallback(async (): Promise<boolean> => {
    if (!isSupabaseConfigured || !supabase) {
      setSession(null);
      setAdminProfile(null);
      setLoading(false);
      return false;
    }
    setLoading(true);
    const { data } = await supabase.auth.getSession();
    const s = data?.session ?? null;
    setSession(s);
    const ok = await loadAdminStatus(s);
    setLoading(false);
    return ok;
  }, [loadAdminStatus]);

  useEffect(() => {
    let mounted = true;
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const s = data?.session ?? null;
      setSession(s);
      await loadAdminStatus(s);
      if (mounted) setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      await loadAdminStatus(nextSession ?? null);
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadAdminStatus]);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setAdminProfile(null);
    setAuthError(null);
    setAuthSchemaMissing(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        adminProfile,
        isAdmin: Boolean(session?.user && adminProfile?.is_active),
        loading,
        authError,
        authSchemaMissing,
        signOut,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
