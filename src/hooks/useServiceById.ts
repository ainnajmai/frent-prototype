import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TimeSlot, BuddyAddOn } from "./useBuddyServices";
import { isExperienceBookable } from '@/lib/experience-management';

export interface ServiceWithDetails {
  id: string;
  buddy_id: string;
  experience_id: string;
  is_available: boolean | null;
  price_modifier: number | null;
  time_slots: TimeSlot[];
  experience: {
    id: string;
    name: string;
    description: string | null;
    duration: string | null;
    base_price: number;
    image_url: string | null;
  } | null;
  addons: BuddyAddOn[];
  buddyProfile: {
    id: string;
    user_id: string;
    rating: number | null;
    total_reviews: number | null;
    is_verified: boolean | null;
    specialties: string[] | null;
  } | null;
  profile: {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
  } | null;
}

export function useServiceById(serviceId: string | null) {
  return useQuery({
    queryKey: ["service-by-id", serviceId],
    queryFn: async (): Promise<ServiceWithDetails | null> => {
      if (!serviceId) return null;

      // Fetch service
      const { data: service, error: serviceError } = await supabase
        .from("buddy_services")
        .select("*")
        .eq("id", serviceId)
        .maybeSingle();

      if (serviceError) throw serviceError;
      if (!service) return null;

      // Fetch experience
      const { data: experience, error: expError } = await supabase
        .from("experiences")
        .select("*")
        .eq("id", service.experience_id)
        .maybeSingle();

      if (expError) throw expError;
      if (!isExperienceBookable(experience, service.is_available === true)) return null;

      // Fetch buddy profile
      const { data: buddyProfile, error: buddyError } = await supabase
        .from("buddy_profiles")
        .select("*")
        .eq("id", service.buddy_id)
        .maybeSingle();

      if (buddyError) throw buddyError;

      // Fetch user profile
      let profile = null;
      if (buddyProfile) {
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url")
          .eq("id", buddyProfile.user_id)
          .maybeSingle();

        if (profileError) throw profileError;
        profile = profileData;
      }

      // Fetch addons
      const { data: addons, error: addonsError } = await supabase
        .from("buddy_addons")
        .select("*")
        .eq("buddy_service_id", service.id);

      if (addonsError) throw addonsError;

      return {
        ...service,
        time_slots: (service.time_slots as unknown as TimeSlot[]) || [],
        experience,
        addons: addons || [],
        buddyProfile,
        profile,
      };
    },
    enabled: !!serviceId,
  });
}
