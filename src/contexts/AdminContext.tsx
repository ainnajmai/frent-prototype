import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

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

  useEffect(() => {
    let isMounted = true;

    const checkAdminStatus = async (userId: string): Promise<boolean> => {
      try {
        const { data, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId)
          .eq('role', 'admin')
          .maybeSingle();

        if (error) {
          console.error('Error checking admin status:', error);
          return false;
        }
        return !!data;
      } catch (err) {
        console.error('Error in checkAdminStatus:', err);
        return false;
      }
    };

    // Check initial session first
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!isMounted) return;
        
        setAdminSession(session);
        setAdminUser(session?.user ?? null);

        if (session?.user) {
          const adminStatus = await checkAdminStatus(session.user.id);
          if (isMounted) {
            setIsAdmin(adminStatus);
          }
        }
      } catch (err) {
        console.error('Error initializing auth:', err);
      } finally {
        if (isMounted) {
          setIsAdminLoading(false);
        }
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return;
        
        setAdminSession(session);
        setAdminUser(session?.user ?? null);

        if (session?.user) {
          const adminStatus = await checkAdminStatus(session.user.id);
          if (isMounted) {
            setIsAdmin(adminStatus);
          }
        } else {
          setIsAdmin(false);
        }
        setIsAdminLoading(false);
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const adminLogin = async (email: string, password: string) => {
    try {
      setIsAdminLoading(true);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.user) {
        // Check if user has admin role
        const { data: roleData, error: roleError } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', data.user.id)
          .eq('role', 'admin')
          .maybeSingle();

        if (roleError) {
          console.error('Role check error:', roleError);
          await supabase.auth.signOut();
          throw new Error('Failed to verify admin status.');
        }

        if (!roleData) {
          await supabase.auth.signOut();
          throw new Error('Access denied. Admin privileges required.');
        }

        // Set state synchronously before returning
        setAdminUser(data.user);
        setAdminSession(data.session);
        setIsAdmin(true);
        setIsAdminLoading(false);
      }

      return { error: null };
    } catch (error) {
      setIsAdminLoading(false);
      return { error: error as Error };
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
