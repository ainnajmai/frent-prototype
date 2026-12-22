import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Check if the logged-in tourist has saved this buddy
export function useIsFavourite(buddyId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["favourite-buddy", user?.id, buddyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favourite_buddies")
        .select("id")
        .eq("tourist_id", user!.id)
        .eq("buddy_id", buddyId!)
        .maybeSingle();

      if (error) throw error;
      return data !== null;
    },
    enabled: !!user?.id && !!buddyId,
  });
}

// Add the buddy if not saved yet, remove it if already saved
export function useToggleFavourite(buddyId: string | undefined) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (isFavourite: boolean) => {
      if (!user?.id || !buddyId) throw new Error("Not authenticated");

      if (isFavourite) {
        const { error } = await supabase
          .from("favourite_buddies")
          .delete()
          .eq("tourist_id", user.id)
          .eq("buddy_id", buddyId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("favourite_buddies")
          .insert({ tourist_id: user.id, buddy_id: buddyId });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favourite-buddy", user?.id, buddyId] });
    },
  });
}