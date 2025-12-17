import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface BuddyProfile {
  id: string;
  user_id: string;
  specialties: string[];
  rating: number;
  total_reviews: number;
  total_sessions: number;
  is_verified: boolean;
  verification_status: string;
  created_at: string;
  updated_at: string;
  profile?: {
    full_name: string | null;
    avatar_url: string | null;
    bio: string | null;
    location: string | null;
    phone?: string | null;
    email?: string | null;
  };
}

export const useBuddies = () => {
  return useQuery({
    queryKey: ["buddies"],
    queryFn: async () => {
      // Fetch buddy profiles
      const { data: buddyProfiles, error: buddyError } = await supabase
        .from("buddy_profiles")
        .select("*")
        .order("rating", { ascending: false });

      if (buddyError) throw buddyError;
      if (!buddyProfiles) return [];

      // Fetch all profiles for these buddies
      const userIds = buddyProfiles.map((bp) => bp.user_id);
      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, bio, location")
        .in("id", userIds);

      if (profileError) throw profileError;

      // Merge the data
      const profileMap = new Map(profiles?.map((p) => [p.id, p]) || []);
      
      return buddyProfiles.map((bp) => ({
        ...bp,
        profile: profileMap.get(bp.user_id) || undefined,
      })) as BuddyProfile[];
    },
  });
};

export const useBuddyProfile = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["buddy-profile", userId],
    queryFn: async () => {
      if (!userId) return null;
      
      const { data: buddyProfile, error: buddyError } = await supabase
        .from("buddy_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (buddyError) throw buddyError;
      if (!buddyProfile) return null;

      // Fetch profile data
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, bio, location, phone, email")
        .eq("id", userId)
        .maybeSingle();

      if (profileError) throw profileError;

      return {
        ...buddyProfile,
        profile: profile || undefined,
      } as BuddyProfile;
    },
    enabled: !!userId,
  });
};
