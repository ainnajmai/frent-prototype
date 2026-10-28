import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { getAdminLoginError, readAdminRoleResult } from '@/lib/admin-auth';

interface AdminContextType {
  isAdmin: boolean;
  isAdminLoading: boolean;
  adminUser: User | null;
  adminSession: Session | null;
  adminLogin: (email: string, password: string) => Promise<{ error: Error | null }>;
  adminLogout: () => Promise<void>;
  logAdminActivity: (
    actionType: string,
    targetType: 'user' | 'booking' | 'report' | 'chat' | 'content' | 'buddy_verification',
    targetId?: string,
    details?: Record<string, unknown>
  ) => Promise<void>;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [adminSession, setAdminSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAdminLoading, setIsAdminLoading] = useState(true);

  const checkAdminStatus = useCallback(async (userId: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle();

    return readAdminRoleResult({ data, error });
  }, []);

  useEffect(() => {
    let isMounted = true;
    let generation = 0;
    const pendingChecks = new Set<ReturnType<typeof setTimeout>>();

    const verifySession = async (session: Session, version: number) => {
      try {
        const adminStatus = await checkAdminStatus(session.user.id);
        if (isMounted && version === generation) {
          setIsAdmin(adminStatus);
        }
      } catch (err) {
        if (isMounted && version === generation) setIsAdmin(false);
        console.error('Unable to verify admin access:', getAdminLoginError(err).message);
      } finally {
        if (isMounted && version === generation) {
          setIsAdminLoading(false);
        }
      }
    };

    // Never await another auth-backed query inside this listener: it holds the auth lock.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!isMounted) return;
        const version = ++generation;
        setAdminSession(session);
        setAdminUser(session?.user ?? null);
        setIsAdmin(false);

        if (!session?.user) {
          setIsAdminLoading(false);
          return;
        }

        setIsAdminLoading(true);
        const timer = setTimeout(() => {
          pendingChecks.delete(timer);
          if (isMounted && version === generation) void verifySession(session, version);
        }, 0);
        pendingChecks.add(timer);
      }
    );

    // Fail closed if session restoration cannot finish; keep the login page usable.
    const loadingTimeout = setTimeout(() => {
      if (isMounted) setIsAdminLoading(false);
    }, 10000);

    return () => {
      isMounted = false;
      generation++;
      clearTimeout(loadingTimeout);
      pendingChecks.forEach(clearTimeout);
      subscription.unsubscribe();
    };
  }, [checkAdminStatus]);

  const adminLogin = async (email: string, password: string) => {
    try {
      setIsAdmin(false);
      setIsAdminLoading(true);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (!data.user || !data.session) {
        throw new Error('Unable to sign in. Please try again.');
      }

      if (data.user) {
        // Check if user has admin role
        const adminStatus = await checkAdminStatus(data.user.id);

        if (!adminStatus) {
          await supabase.auth.signOut();
          throw new Error('Access denied. Admin privileges required.');
        }

        // Set state synchronously
        setAdminUser(data.user);
        setAdminSession(data.session);
        setIsAdmin(true);
        setIsAdminLoading(false);
      }

      return { error: null };
    } catch (error) {
      return { error: getAdminLoginError(error) };
    } finally {
      setIsAdminLoading(false);
    }
  };

  const adminLogout = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setAdminUser(null);
    setAdminSession(null);
  };

  const logAdminActivity = async (
    actionType: string,
    targetType: 'user' | 'booking' | 'report' | 'chat' | 'content' | 'buddy_verification',
    targetId?: string,
    details?: Record<string, unknown>
  ) => {
    if (!adminUser) return;

    await supabase.from('admin_activity_logs').insert([{
      admin_id: adminUser.id,
      action_type: actionType,
      target_type: targetType,
      target_id: targetId,
      details: details || {},
    }] as any);
  };

  return (
    <AdminContext.Provider
      value={{
        isAdmin,
        isAdminLoading,
        adminUser,
        adminSession,
        adminLogin,
        adminLogout,
        logAdminActivity,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (context === undefined) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};
