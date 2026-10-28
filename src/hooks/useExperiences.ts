import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Experience {
  id: string;
  name: string;
  description: string | null;
  duration: string | null;
  image_url: string | null;
  base_price: number;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export const useExperiences = () => {
  return useQuery({
    queryKey: ["experiences"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("experiences")
        .select("*")
        .eq('is_hidden', false)
        .order("created_at", { ascending: true });

      if (error) {
        throw error;
      }

      return data as Experience[];
    },
  });
};
