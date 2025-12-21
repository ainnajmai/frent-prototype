import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AppRole = "tourist" | "buddy";
type ActiveMode = "tourist" | "buddy";

interface AuthContextType {
  isLoggedIn: boolean;
  user: User | null;
  session: Session | null;
  userRoles: AppRole[];
  activeMode: ActiveMode;
  loading: boolean;
  hasBuddyRole: boolean;
  hasTouristRole: boolean;
  buddyOnboardingCompleted: boolean;
  login: (email: string, password: string) => Promise<{ error: Error | null }>;
  signup: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
  switchToMode: (mode: ActiveMode) => void;
  addBuddyRole: () => Promise<{ error: Error | null }>;
  completeBuddyOnboarding: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper to get active mode from localStorage
const getStoredActiveMode = (): ActiveMode => {
  const stored = localStorage.getItem("activeMode");
  return stored === "buddy" ? "buddy" : "tourist";
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userRoles, setUserRoles] = useState<AppRole[]>([]);
  const [activeMode, setActiveMode] = useState<ActiveMode>(getStoredActiveMode());
  const [loading, setLoading] = useState(true);
  const [buddyOnboardingCompleted, setBuddyOnboardingCompleted] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let hasSetLoading = false;
    
    const setLoadingOnce = (value: boolean) => {
      if (isMounted && !hasSetLoading && !value) {
        hasSetLoading = true;
        setLoading(false);
      } else if (isMounted && value && !hasSetLoading) {
        setLoading(true);
      }
    };
    
    // Failsafe timeout - always clear loading after 2 seconds max
    const loadingTimeout = setTimeout(() => {
      if (isMounted && !hasSetLoading) {
        console.log("Auth loading timeout reached, forcing loading to false");
        hasSetLoading = true;
        setLoading(false);
      }
    }, 2000);
    
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!isMounted) return;
        
        setSession(session);
        setUser(session?.user ?? null);
        setLoadingOnce(false);
        
        // Defer role fetching with setTimeout to avoid deadlock
        if (session?.user) {
          setTimeout(() => {
            if (isMounted) {
              fetchUserRoles(session.user.id);
            }
          }, 0);
        } else {
          setUserRoles([]);
          setBuddyOnboardingCompleted(false);
        }
      }
    );

    // THEN check for existing session with error handling
    supabase.auth.getSession()
      .then(({ data: { session }, error }) => {
        if (!isMounted) return;
        if (error) {
          console.error("Error getting session:", error);
        }
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchUserRoles(session.user.id);
        }
        setLoadingOnce(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error("Failed to get session:", err);
        setLoadingOnce(false);
      });

    return () => {
      isMounted = false;
      clearTimeout(loadingTimeout);
      subscription.unsubscribe();
    };
  }, []);

  const fetchUserRoles = async (userId: string) => {
    try {
      // Fetch all roles for the user
      const { data: rolesData, error: rolesError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);

      if (rolesError) {
        console.error("Error fetching user roles:", rolesError);
        return;
      }

      const roles = rolesData?.map(r => r.role as AppRole) || [];
      setUserRoles(roles);

      // If user has buddy role, check if onboarding is completed
      if (roles.includes("buddy")) {
        const { data: buddyProfile } = await supabase
          .from("buddy_profiles")
          .select("onboarding_completed")
          .eq("user_id", userId)
          .maybeSingle();
        
        setBuddyOnboardingCompleted(buddyProfile?.onboarding_completed || false);
      }
    } catch (err) {
      console.error("Error in fetchUserRoles:", err);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (!error) {
        // Always reset to tourist mode on fresh login
        setActiveMode("tourist");
        localStorage.setItem("activeMode", "tourist");
      }
      
      return { error: error as Error | null };
    } catch (err) {
      return { error: err as Error };
    }
  };

  // Signup without role selection - users start as tourists by default
  const signup = async (email: string, password: string, fullName: string) => {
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

      // If signup successful and user exists, add tourist role by default
      if (data.user) {
        const { error: roleError } = await supabase
          .from("user_roles")
          .insert({ user_id: data.user.id, role: "tourist" as AppRole });

        if (roleError) {
          console.error("Error adding tourist role:", roleError);
        }

        setUserRoles(["tourist"]);
      }

      return { error: null };
    } catch (err) {
      return { error: err as Error };
    }
  };

  const logout = async () => {
    // Clear all state immediately
    setUserRoles([]);
    setUser(null);
    setSession(null);
    setBuddyOnboardingCompleted(false);
    setActiveMode("tourist");
    
    // Clear all localStorage items related to the app
    localStorage.removeItem("activeMode");
    
    // Clear Supabase's internal auth storage
    const supabaseAuthKey = `sb-${import.meta.env.VITE_SUPABASE_PROJECT_ID}-auth-token`;
    localStorage.removeItem(supabaseAuthKey);
    
    // Also clear any other potential supabase keys
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('sb-') || key.startsWith('supabase')) {
        localStorage.removeItem(key);
      }
    });
    
    try {
      // Sign out from Supabase
      await supabase.auth.signOut({ scope: 'global' });
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const switchToMode = (mode: ActiveMode) => {
    setActiveMode(mode);
    localStorage.setItem("activeMode", mode);
  };

  const addBuddyRole = async () => {
    if (!user) return { error: new Error("Not authenticated") };

    try {
      // Check if buddy role already exists
      const existingRole = userRoles.includes("buddy");
      if (existingRole) {
        return { error: null };
      }

      // Add buddy role
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({ user_id: user.id, role: "buddy" as AppRole });

      if (roleError) {
        console.error("Error adding buddy role:", roleError);
        return { error: roleError as Error };
      }

      // Create buddy profile
      const { error: buddyError } = await supabase
        .from("buddy_profiles")
        .insert({ user_id: user.id, onboarding_completed: false });

      if (buddyError) {
        console.error("Error creating buddy profile:", buddyError);
      }

      setUserRoles(prev => [...prev, "buddy"]);
      setBuddyOnboardingCompleted(false);
      
      return { error: null };
    } catch (err) {
      return { error: err as Error };
    }
  };

  const completeBuddyOnboarding = async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from("buddy_profiles")
        .update({ onboarding_completed: true })
        .eq("user_id", user.id);

      if (error) {
        console.error("Error completing onboarding:", error);
        return;
      }

      setBuddyOnboardingCompleted(true);
    } catch (err) {
      console.error("Error in completeBuddyOnboarding:", err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn: !!session,
        user,
        session,
        userRoles,
        activeMode,
        loading,
        hasBuddyRole: userRoles.includes("buddy"),
        hasTouristRole: userRoles.includes("tourist"),
        buddyOnboardingCompleted,
        login,
        signup,
        logout,
        switchToMode,
        addBuddyRole,
        completeBuddyOnboarding,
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
