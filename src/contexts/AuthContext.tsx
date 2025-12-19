import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AppRole = "tourist" | "buddy";

interface AuthContextType {
  isLoggedIn: boolean;
  user: User | null;
  session: Session | null;
  userRole: AppRole | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error: Error | null }>;
  signup: (email: string, password: string, fullName: string, role: AppRole) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
  setUserRole: (role: AppRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRoleState] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Defer role fetching with setTimeout to avoid deadlock
        if (session?.user) {
          setTimeout(() => {
            fetchUserRole(session.user.id);
          }, 0);
        } else {
          setUserRoleState(null);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserRole(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        console.error("Error fetching user role:", error);
        return;
      }

      if (data) {
        setUserRoleState(data.role as AppRole);
      }
    } catch (err) {
      console.error("Error in fetchUserRole:", err);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error: error as Error | null };
    } catch (err) {
      return { error: err as Error };
    }
  };

  const signup = async (email: string, password: string, fullName: string, role: AppRole) => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        return { error: error as Error };
      }

      // If signup successful and user exists, add their role
      if (data.user) {
        const { error: roleError } = await supabase
          .from("user_roles")
          .insert({ user_id: data.user.id, role });

        if (roleError) {
          console.error("Error adding user role:", roleError);
        }

        // If buddy role, create buddy_profile
        if (role === "buddy") {
          const { error: buddyError } = await supabase
            .from("buddy_profiles")
            .insert({ user_id: data.user.id });

          if (buddyError) {
            console.error("Error creating buddy profile:", buddyError);
          }
        }

        setUserRoleState(role);
      }

      return { error: null };
    } catch (err) {
      return { error: err as Error };
    }
  };

  const logout = async () => {
    try {
      setUserRoleState(null);
      setUser(null);
      setSession(null);
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const setUserRole = async (role: AppRole) => {
    if (!user) return;

    try {
      // Check if role already exists
      const { data: existingRole } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_id", user.id)
        .eq("role", role)
        .maybeSingle();

      if (!existingRole) {
        const { error } = await supabase
          .from("user_roles")
          .insert({ user_id: user.id, role });

        if (error) {
          console.error("Error setting user role:", error);
          return;
        }

        // If buddy role, create buddy_profile if doesn't exist
        if (role === "buddy") {
          const { data: existingBuddy } = await supabase
            .from("buddy_profiles")
            .select("id")
            .eq("user_id", user.id)
            .maybeSingle();

          if (!existingBuddy) {
            await supabase
              .from("buddy_profiles")
              .insert({ user_id: user.id });
          }
        }
      }

      setUserRoleState(role);
    } catch (err) {
      console.error("Error in setUserRole:", err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn: !!session,
        user,
        session,
        userRole,
        loading,
        login,
        signup,
        logout,
        setUserRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
