import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isExperienceBookable } from '@/lib/experience-management';

export interface TimeSlot {
  start: string;
  end: string;
}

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
  time_slots: TimeSlot[];
  experience?: {
    id: string;
    name: string;
    description: string | null;
    duration: string | null;
    base_price: number;
    image_url: string | null;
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
      return services.filter(service => {
        const experience = experiences?.find(e => e.id === service.experience_id) ?? null;
        return isExperienceBookable(experience, service.is_available === true);
      }).map((service) => ({
        ...service,
        time_slots: (service.time_slots as unknown as TimeSlot[]) || [],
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
        time_slots: (service.time_slots as unknown as TimeSlot[]) || [],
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
      location?: string;
      tags?: string[];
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
          location: data.location || null,
          tags: data.tags || [],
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
      image_url?: string;
      time_slots?: TimeSlot[];
      location?: string;
      tags?: string[];
    }) => {
      // Update experience
      const { error: expError } = await supabase
        .from("experiences")
        .update({
          name: data.name,
          description: data.description,
          duration: data.duration,
          base_price: data.price,
          image_url: data.image_url,
          location: data.location || null,
          tags: data.tags || [],
        })
        .eq("id", data.experienceId);

      if (expError) throw expError;

      // Update time slots on buddy_service
      if (data.time_slots !== undefined) {
        const { error: serviceError } = await supabase
          .from("buddy_services")
          .update({ time_slots: JSON.parse(JSON.stringify(data.time_slots)) })
          .eq("id", data.serviceId);

        if (serviceError) throw serviceError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-buddy-services"] });
      queryClient.invalidateQueries({ queryKey: ["available-services"] });
    },
  });
}

export function useUploadServiceImage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ file, experienceId }: { file: File; experienceId: string }) => {
      if (!user?.id) throw new Error("Not authenticated");

      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${experienceId}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("service-images")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("service-images")
        .getPublicUrl(fileName);

      // Update experience with image URL
      const { error: updateError } = await supabase
        .from("experiences")
        .update({ image_url: urlData.publicUrl })
        .eq("id", experienceId);

      if (updateError) throw updateError;

      return urlData.publicUrl;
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

export function useDeleteBuddyService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { serviceId: string; experienceId: string }) => {
      // Delete atomically: the booking guard runs before cascading to services/add-ons.
      const { error: expError } = await supabase
        .from("experiences")
        .delete()
        .eq("id", data.experienceId)
        .select('id')
        .single();

      if (expError) throw expError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-buddy-services"] });
      queryClient.invalidateQueries({ queryKey: ["available-services"] });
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
        .in("id", experienceIds)
        .eq('is_hidden', false);

      if (expError) throw expError;

      if (!experiences?.length) return [];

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
