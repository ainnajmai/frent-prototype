export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      admin_activity_logs: {
        Row: {
          action_type: string
          admin_id: string
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          admin_id: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type: string
        }
        Update: {
          action_type?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          addon_quantities: Json | null
          booking_date: string
          buddy_id: string
          completed_at: string | null
          created_at: string
          end_time: string
          experience_id: string
          id: string
          notes: string | null
          pax_count: number
          scheduled_end_at: string | null
          selected_addons: string[] | null
          start_time: string
          status: Database["public"]["Enums"]["booking_status"]
          total_price: number
          tourist_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addon_quantities?: Json | null
          booking_date: string
          buddy_id: string
          completed_at?: string | null
          created_at?: string
          end_time: string
          experience_id: string
          id?: string
          notes?: string | null
          pax_count?: number
          scheduled_end_at?: string | null
          selected_addons?: string[] | null
          start_time: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_price: number
          tourist_id: string
          updated_at?: string
        }
        Update: {
          addon_quantities?: Json | null
          booking_date?: string
          buddy_id?: string
          completed_at?: string | null
          created_at?: string
          end_time?: string
          experience_id?: string
          id?: string
          notes?: string | null
          pax_count?: number
          scheduled_end_at?: string | null
          selected_addons?: string[] | null
          start_time?: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_price?: number
          tourist_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_buddy_id_fkey"
            columns: ["buddy_id"]
            isOneToOne: false
            referencedRelation: "buddy_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      buddy_addons: {
        Row: {
          buddy_service_id: string
          created_at: string
          description: string | null
          id: string
          name: string
          price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buddy_service_id: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          price?: number
          updated_at?: string
        }
        Update: {
          buddy_service_id?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "buddy_addons_buddy_service_id_fkey"
            columns: ["buddy_service_id"]
            isOneToOne: false
            referencedRelation: "buddy_services"
            referencedColumns: ["id"]
          },
        ]
      }
      buddy_blocked_dates: {
        Row: {
          blocked_date: string
          buddy_id: string
          created_at: string
          id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_date: string
          buddy_id: string
          created_at?: string
          id?: string
          reason?: string | null
        }
        Update: {
          blocked_date?: string
          buddy_id?: string
          created_at?: string
          id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "buddy_blocked_dates_buddy_id_fkey"
            columns: ["buddy_id"]
            isOneToOne: false
            referencedRelation: "buddy_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      buddy_profiles: {
        Row: {
          created_at: string
          id: string
          is_verified: boolean | null
          onboarding_completed: boolean | null
          rating: number | null
          specialties: string[] | null
          total_reviews: number | null
          total_sessions: number | null
          updated_at: string
          user_id: string
          verification_status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_verified?: boolean | null
          onboarding_completed?: boolean | null
          rating?: number | null
          specialties?: string[] | null
          total_reviews?: number | null
          total_sessions?: number | null
          updated_at?: string
          user_id: string
          verification_status?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_verified?: boolean | null
          onboarding_completed?: boolean | null
          rating?: number | null
          specialties?: string[] | null
          total_reviews?: number | null
          total_sessions?: number | null
          updated_at?: string
          user_id?: string
          verification_status?: string | null
        }
        Relationships: []
      }
      buddy_schedule: {
        Row: {
          buddy_id: string
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_available: boolean | null
          start_time: string
        }
        ComputedFields: never
        Insert: {
          buddy_id: string
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_available?: boolean | null
          start_time: string
        }
        Update: {
          buddy_id?: string
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_available?: boolean | null
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "buddy_schedule_buddy_id_fkey"
            columns: ["buddy_id"]
            isOneToOne: false
            referencedRelation: "buddy_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      buddy_services: {
        Row: {
          buddy_id: string
          created_at: string
          experience_id: string
          id: string
          is_available: boolean | null
          price_modifier: number | null
          time_slots: Json | null
        }
        ComputedFields: never
        Insert: {
          buddy_id: string
          created_at?: string
          experience_id: string
          id?: string
          is_available?: boolean | null
          price_modifier?: number | null
          time_slots?: Json | null
        }
        Update: {
          buddy_id?: string
          created_at?: string
          experience_id?: string
          id?: string
          is_available?: boolean | null
          price_modifier?: number | null
          time_slots?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "buddy_services_buddy_id_fkey"
            columns: ["buddy_id"]
            isOneToOne: false
            referencedRelation: "buddy_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buddy_services_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_flags: {
        Row: {
          action_taken: string | null
          created_at: string
          flagged_by: string
          id: string
          message_id: string
          reason: string
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: string | null
          created_at?: string
          flagged_by: string
          id?: string
          message_id: string
          reason: string
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          action_taken?: string | null
          created_at?: string
          flagged_by?: string
          id?: string
          message_id?: string
          reason?: string
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_flags_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      content_moderation: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          id: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: []
      }
      escrow_transactions: {
        Row: {
          amount: number
          booking_id: string
          buddy_payout: number
          created_at: string
          id: string
          payment_intent_id: string
          platform_fee: number
          released_at: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id: string
          buddy_payout?: number
          created_at?: string
          id?: string
          payment_intent_id: string
          platform_fee?: number
          released_at?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          booking_id?: string
          buddy_payout?: number
          created_at?: string
          id?: string
          payment_intent_id?: string
          platform_fee?: number
          released_at?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "escrow_transactions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escrow_transactions_payment_intent_id_fkey"
            columns: ["payment_intent_id"]
            isOneToOne: false
            referencedRelation: "payment_intents"
            referencedColumns: ["id"]
          },
        ]
      }
      experiences: {
        Row: {
          approval_status: string | null
          base_price: number
          created_at: string
          description: string | null
          duration: string | null
          id: string
          image_url: string | null
          is_approved: boolean | null
          is_hidden: boolean
          location: string | null
          name: string
          tags: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_status?: string | null
          base_price?: number
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          image_url?: string | null
          is_approved?: boolean | null
          is_hidden?: boolean
          location?: string | null
          name: string
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          approval_status?: string | null
          base_price?: number
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          image_url?: string | null
          is_approved?: boolean | null
          is_hidden?: boolean
          location?: string | null
          name?: string
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      favourite_buddies: {
        Row: {
          buddy_id: string
          created_at: string
          id: string
          tourist_id: string
        }
        ComputedFields: never
        Insert: {
          buddy_id: string
          created_at?: string
          id?: string
          tourist_id: string
        }
        Update: {
          buddy_id?: string
          created_at?: string
          id?: string
          tourist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourite_buddies_buddy_id_fkey"
            columns: ["buddy_id"]
            isOneToOne: false
            referencedRelation: "buddy_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          booking_id: string | null
          content: string
          created_at: string
          id: string
          is_read: boolean | null
          receiver_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          content: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          receiver_id: string
          sender_id: string
        }
        Update: {
          booking_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean | null
          receiver_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          data: Json | null
          id: string
          is_read: boolean | null
          message: string
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean | null
          message: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean | null
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_intents: {
        Row: {
          amount: number
          booking_id: string
          charged_at: string | null
          created_at: string
          id: string
          payment_details: Json | null
          payment_method: string
          status: Database["public"]["Enums"]["payment_status"]
          tourist_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id: string
          charged_at?: string | null
          created_at?: string
          id?: string
          payment_details?: Json | null
          payment_method?: string
          status?: Database["public"]["Enums"]["payment_status"]
          tourist_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          booking_id?: string
          charged_at?: string | null
          created_at?: string
          id?: string
          payment_details?: Json | null
          payment_method?: string
          status?: Database["public"]["Enums"]["payment_status"]
          tourist_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_intents_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          chat_disabled: boolean | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          is_suspended: boolean | null
          location: string | null
          phone: string | null
          suspension_reason: string | null
          suspension_until: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          chat_disabled?: boolean | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          is_suspended?: boolean | null
          location?: string | null
          phone?: string | null
          suspension_reason?: string | null
          suspension_until?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          chat_disabled?: boolean | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          is_suspended?: boolean | null
          location?: string | null
          phone?: string | null
          suspension_reason?: string | null
          suspension_until?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          evidence: string | null
          id: string
          reason: string
          report_type: string
          reported_booking_id: string | null
          reported_user_id: string | null
          reporter_id: string
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence?: string | null
          id?: string
          reason: string
          report_type: string
          reported_booking_id?: string | null
          reported_user_id?: string | null
          reporter_id: string
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          evidence?: string | null
          id?: string
          reason?: string
          report_type?: string
          reported_booking_id?: string | null
          reported_user_id?: string | null
          reporter_id?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reported_booking_id_fkey"
            columns: ["reported_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string
          buddy_id: string
          buddy_rating: number
          buddy_replied_at: string | null
          buddy_reply: string | null
          comment: string | null
          created_at: string
          id: string
          tourist_id: string
          trip_rating: number
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          buddy_id: string
          buddy_rating: number
          buddy_replied_at?: string | null
          buddy_reply?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          tourist_id: string
          trip_rating: number
        }
        Update: {
          booking_id?: string
          buddy_id?: string
          buddy_rating?: number
          buddy_replied_at?: string | null
          buddy_reply?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          tourist_id?: string
          trip_rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_buddy_id_fkey"
            columns: ["buddy_id"]
            isOneToOne: false
            referencedRelation: "buddy_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_history: {
        Row: {
          amount: number
          booking_id: string
          created_at: string
          description: string | null
          id: string
          transaction_type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id: string
          created_at?: string
          description?: string | null
          id?: string
          transaction_type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        Update: {
          amount?: number
          booking_id?: string
          created_at?: string
          description?: string | null
          id?: string
          transaction_type?: Database["public"]["Enums"]["transaction_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transaction_history_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_warnings: {
        Row: {
          created_at: string
          id: string
          issued_by: string
          reason: string
          severity: string
          suspension_until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          issued_by: string
          reason: string
          severity?: string
          suspension_until?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          issued_by?: string
          reason?: string
          severity?: string
          suspension_until?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_experience_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          approval_status: string
          base_price: number
          booking_count: number
          created_at: string
          description: string
          duration: string
          id: string
          image_url: string
          is_hidden: boolean
          location: string
          name: string
        }[]
      }
      admin_manage_experience: {
        Args: { _action: string; _experience_id: string }
        Returns: undefined
      }
      get_buddy_profile_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "tourist" | "buddy" | "admin"
      booking_status: "pending" | "ongoing" | "completed" | "cancelled"
      payment_status:
        | "pending"
        | "authorized"
        | "charged"
        | "in_escrow"
        | "released"
        | "refunded"
        | "partially_refunded"
      transaction_type:
        | "charge"
        | "refund"
        | "partial_refund"
        | "payout"
        | "platform_fee"
        | "penalty"
        | "cancellation_fee"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["tourist", "buddy", "admin"],
      booking_status: ["pending", "ongoing", "completed", "cancelled"],
      payment_status: [
        "pending",
        "authorized",
        "charged",
        "in_escrow",
        "released",
        "refunded",
        "partially_refunded",
      ],
      transaction_type: [
        "charge",
        "refund",
        "partial_refund",
        "payout",
        "platform_fee",
        "penalty",
        "cancellation_fee",
      ],
    },
  },
} as const
