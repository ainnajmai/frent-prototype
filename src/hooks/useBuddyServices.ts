import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface BuddyAddOn {
  id: string;
  name: string;
  price: number;
  description: string | null;
  buddy_service_id: string;
}

export interface BuddyService {
  id: string;
  buddy_id: string;
  experience_id: string;
  is_available: boolean | null;
  price_modifier: number | null;
  experience?: {
    id: string;
    name: string;
    description: string | null;
    duration: string | null;
    base_price: number;
  };
  addons: BuddyAddOn[];
}

export function useBuddyServices(buddyProfileId?: string) {
  return useQuery({
    queryKey: ["buddy-services", buddyProfileId],
    queryFn: async () => {
      if (!buddyProfileId) return [];

      // Fetch services
      const { data: services, error: servicesError } = await supabase
        .from("buddy_services")
        .select("*")
        .eq("buddy_id", buddyProfileId);

      if (servicesError) throw servicesError;

      // Fetch experiences for these services
      const experienceIds = services.map((s) => s.experience_id);
      const { data: experiences, error: expError } = await supabase
        .from("experiences")
        .select("*")
        .in("id", experienceIds);

      if (expError) throw expError;

      // Fetch addons for these services
      const serviceIds = services.map((s) => s.id);
      const { data: addons, error: addonsError } = await supabase
        .from("buddy_addons")
        .select("*")
        .in("buddy_service_id", serviceIds);

      if (addonsError) throw addonsError;

      // Combine data
      return services.map((service) => ({
        ...service,
        experience: experiences?.find((e) => e.id === service.experience_id),
        addons: addons?.filter((a) => a.buddy_service_id === service.id) || [],
      })) as BuddyService[];
    },
    enabled: !!buddyProfileId,
  });
}

export function useMyBuddyServices() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["my-buddy-services", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get buddy profile id first
      const { data: buddyProfile, error: profileError } = await supabase
        .from("buddy_profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profileError || !buddyProfile) return [];

      // Fetch services
      const { data: services, error: servicesError } = await supabase
        .from("buddy_services")
        .select("*")
        .eq("buddy_id", buddyProfile.id);

      if (servicesError) throw servicesError;

      if (!services || services.length === 0) return [];

      // Fetch experiences for these services
      const experienceIds = services.map((s) => s.experience_id);
      const { data: experiences, error: expError } = await supabase
        .from("experiences")
        .select("*")
        .in("id", experienceIds);

      if (expError) throw expError;

      // Fetch addons for these services
      const serviceIds = services.map((s) => s.id);
      const { data: addons, error: addonsError } = await supabase
        .from("buddy_addons")
        .select("*")
        .in("buddy_service_id", serviceIds);

      if (addonsError) throw addonsError;

      // Combine data
      return services.map((service) => ({
        ...service,
        experience: experiences?.find((e) => e.id === service.experience_id),
        addons: addons?.filter((a) => a.buddy_service_id === service.id) || [],
      })) as BuddyService[];
    },
    enabled: !!user?.id,
  });
}

export function useCreateBuddyService() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: {
      name: string;
      description: string;
      duration: string;
      price: number;
    }) => {
      if (!user?.id) throw new Error("Not authenticated");

      // Get or create buddy profile
      let { data: buddyProfile, error: profileError } = await supabase
        .from("buddy_profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!buddyProfile) {
        const { data: newProfile, error: createError } = await supabase
          .from("buddy_profiles")
          .insert({ user_id: user.id })
          .select("id")
          .single();
        if (createError) throw createError;
        buddyProfile = newProfile;
      }

      // Create experience first
      const { data: experience, error: expError } = await supabase
        .from("experiences")
        .insert({
          name: data.name,
          description: data.description,
          duration: data.duration,
          base_price: data.price,
        })
        .select()
        .single();

      if (expError) throw expError;

      // Create buddy service
      const { error: serviceError } = await supabase.from("buddy_services").insert({
        buddy_id: buddyProfile.id,
        experience_id: experience.id,
        is_available: true,
        price_modifier: 0,
      });

      if (serviceError) throw serviceError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-buddy-services"] });
      queryClient.invalidateQueries({ queryKey: ["available-services"] });
    },
  });
}

export function useUpdateBuddyService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      serviceId: string;
      experienceId: string;
      name: string;
      description: string;
      duration: string;
      price: number;
    }) => {
      // Update experience
      const { error } = await supabase
        .from("experiences")
        .update({
          name: data.name,
          description: data.description,
          duration: data.duration,
          base_price: data.price,
        })
        .eq("id", data.experienceId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-buddy-services"] });
      queryClient.invalidateQueries({ queryKey: ["available-services"] });
    },
  });
}

export function useCreateAddOn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      buddyServiceId: string;
      name: string;
      price: number;
      description?: string;
    }) => {
      const { error } = await supabase.from("buddy_addons").insert({
        buddy_service_id: data.buddyServiceId,
        name: data.name,
        price: data.price,
        description: data.description || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-buddy-services"] });
    },
  });
}

export function useUpdateAddOn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      addOnId: string;
      name: string;
      price: number;
      description?: string;
    }) => {
      const { error } = await supabase
        .from("buddy_addons")
        .update({
          name: data.name,
          price: data.price,
          description: data.description || null,
        })
        .eq("id", data.addOnId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-buddy-services"] });
    },
  });
}

export function useDeleteAddOn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (addOnId: string) => {
      const { error } = await supabase.from("buddy_addons").delete().eq("id", addOnId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-buddy-services"] });
    },
  });
}

// Hook to get all available services from all buddies for the explore page
export function useAvailableServices() {
  return useQuery({
    queryKey: ["available-services"],
    queryFn: async () => {
      // Fetch all buddy services that are available
      const { data: services, error: servicesError } = await supabase
        .from("buddy_services")
        .select("*")
        .eq("is_available", true);

      if (servicesError) throw servicesError;
      if (!services || services.length === 0) return [];

      // Get unique experience IDs
      const experienceIds = [...new Set(services.map((s) => s.experience_id))];

      // Fetch experiences
      const { data: experiences, error: expError } = await supabase
        .from("experiences")
        .select("*")
        .in("id", experienceIds);

      if (expError) throw expError;

      // Fetch buddy profiles for these services
      const buddyIds = [...new Set(services.map((s) => s.buddy_id))];
      const { data: buddyProfiles, error: buddyError } = await supabase
        .from("buddy_profiles")
        .select("*")
        .in("id", buddyIds);

      if (buddyError) throw buddyError;

      // Fetch user profiles for buddies
      const userIds = buddyProfiles?.map((b) => b.user_id) || [];
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("id", userIds);

      if (profilesError) throw profilesError;

      // Fetch addons
      const serviceIds = services.map((s) => s.id);
      const { data: addons, error: addonsError } = await supabase
        .from("buddy_addons")
        .select("*")
        .in("buddy_service_id", serviceIds);

      if (addonsError) throw addonsError;

      // Combine and return unique experiences with buddy info
      return experiences?.map((exp) => {
        const service = services.find((s) => s.experience_id === exp.id);
        const buddyProfile = buddyProfiles?.find((b) => b.id === service?.buddy_id);
        const profile = profiles?.find((p) => p.id === buddyProfile?.user_id);
        const serviceAddons = addons?.filter((a) => a.buddy_service_id === service?.id) || [];

        return {
          ...exp,
          service,
          buddyProfile,
          profile,
          addons: serviceAddons,
        };
      }) || [];
    },
  });
}
