import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useProfileById } from "@/hooks/useProfile";
import { useBuddyServices } from "@/hooks/useBuddyServices";
import { useBuddyReviews } from "@/hooks/useReviews";

interface ExperienceToFlag {
  id: string;
  name: string;
}

/**
 * Data fetching and UI state for the ViewBuddyProfile page (CR-a).
 * Keeps the page in the presentation layer, with no direct Supabase access.
 */
export function useViewBuddyProfile(buddyId: string | undefined) {
  const { loading: authLoading } = useAuth();
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [flagExperienceOpen, setFlagExperienceOpen] = useState(false);
  const [experienceToFlag, setExperienceToFlag] = useState<ExperienceToFlag | null>(null);

  // Get buddy profile to find user_id
  const { data: buddyProfile } = useQuery({
    queryKey: ["buddy-profile", buddyId],
    queryFn: async () => {
      if (!buddyId) return null;
      const { data, error } = await supabase
        .from("buddy_profiles")
        .select("*")
        .eq("id", buddyId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!buddyId,
  });

  const { data: profile, isLoading: profileLoading } = useProfileById(buddyProfile?.user_id);
  const { data: services, isLoading: servicesLoading } = useBuddyServices(buddyId);
  const { data: reviews, isLoading: reviewsLoading } = useBuddyReviews(buddyId);

  const averageRating = reviews && reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.buddy_rating, 0) / reviews.length).toFixed(1)
    : "0.0";

  const openFlagExperience = (experience: ExperienceToFlag) => {
    setExperienceToFlag(experience);
    setFlagExperienceOpen(true);
  };

  return {
    buddyProfile,
    profile,
    services,
    reviews,
    averageRating,
    isLoading: authLoading || profileLoading || !buddyId,
    servicesLoading,
    reviewsLoading,
    reportDialogOpen,
    setReportDialogOpen,
    flagExperienceOpen,
    setFlagExperienceOpen,
    experienceToFlag,
    openFlagExperience,
  };
}
