import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export interface BookedSlot {
  start_time: string;
  end_time: string;
  status: string;
}

export const useBookedSlots = (buddyId: string | null | undefined, date: Date | undefined) => {
  return useQuery({
    queryKey: ["booked-slots", buddyId, date ? format(date, "yyyy-MM-dd") : null],
    queryFn: async () => {
      if (!buddyId || !date) return [];

      const dateStr = format(date, "yyyy-MM-dd");
      
      const { data, error } = await supabase
        .from("bookings")
        .select("start_time, end_time, status")
        .eq("buddy_id", buddyId)
        .eq("booking_date", dateStr)
        .in("status", ["pending", "ongoing"]);

      if (error) throw error;
      return (data || []) as BookedSlot[];
    },
    enabled: !!buddyId && !!date,
  });
};
