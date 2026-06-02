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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ghost_coo_brand_voice: {
        Row: {
          banned_words: string[]
          created_at: string
          greenlight_words: string[]
          id: string
          subscriber_email: string | null
          updated_at: string
          user_id: string
          voice_archetype: string
        }
        Insert: {
          banned_words?: string[]
          created_at?: string
          greenlight_words?: string[]
          id?: string
          subscriber_email?: string | null
          updated_at?: string
          user_id: string
          voice_archetype?: string
        }
        Update: {
          banned_words?: string[]
          created_at?: string
          greenlight_words?: string[]
          id?: string
          subscriber_email?: string | null
          updated_at?: string
          user_id?: string
          voice_archetype?: string
        }
        Relationships: []
      }
      ghost_coo_content_vault: {
        Row: {
          anchor: string
          blog: string | null
          business_profile: string | null
          created_at: string
          id: string
          instagram: string | null
          linkedin: string | null
          subscriber_email: string | null
          theme: string | null
          theme_mix: string | null
          user_id: string
        }
        Insert: {
          anchor: string
          blog?: string | null
          business_profile?: string | null
          created_at?: string
          id?: string
          instagram?: string | null
          linkedin?: string | null
          subscriber_email?: string | null
          theme?: string | null
          theme_mix?: string | null
          user_id: string
        }
        Update: {
          anchor?: string
          blog?: string | null
          business_profile?: string | null
          created_at?: string
          id?: string
          instagram?: string | null
          linkedin?: string | null
          subscriber_email?: string | null
          theme?: string | null
          theme_mix?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ghost_coo_crm: {
        Row: {
          business_profile: string
          client_email: string | null
          client_name: string
          company_name: string | null
          contact_name: string | null
          core_life_blocker: string | null
          created_at: string
          custom_metadata: Json
          id: string
          instruction_video_link: string | null
          last_contacted_at: string
          networking_origin: string | null
          patient_name: string | null
          pipeline_stage: string
          prescription_duration: string | null
          primary_ailment: string | null
          sme_infrastructure_stack: string | null
          tags: string[]
          target_automation_goal: string | null
          user_id: string | null
        }
        Insert: {
          business_profile: string
          client_email?: string | null
          client_name: string
          company_name?: string | null
          contact_name?: string | null
          core_life_blocker?: string | null
          created_at?: string
          custom_metadata?: Json
          id?: string
          instruction_video_link?: string | null
          last_contacted_at?: string
          networking_origin?: string | null
          patient_name?: string | null
          pipeline_stage: string
          prescription_duration?: string | null
          primary_ailment?: string | null
          sme_infrastructure_stack?: string | null
          tags?: string[]
          target_automation_goal?: string | null
          user_id?: string | null
        }
        Update: {
          business_profile?: string
          client_email?: string | null
          client_name?: string
          company_name?: string | null
          contact_name?: string | null
          core_life_blocker?: string | null
          created_at?: string
          custom_metadata?: Json
          id?: string
          instruction_video_link?: string | null
          last_contacted_at?: string
          networking_origin?: string | null
          patient_name?: string | null
          pipeline_stage?: string
          prescription_duration?: string | null
          primary_ailment?: string | null
          sme_infrastructure_stack?: string | null
          tags?: string[]
          target_automation_goal?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ghost_coo_ledger: {
        Row: {
          accounting_head: string | null
          amount: number
          business_profile: string
          created_at: string
          description: string | null
          gst_applicable: boolean
          id: string
          party_name: string | null
          subscriber_id: string
          transaction_type: string
          updated_at: string
        }
        Insert: {
          accounting_head?: string | null
          amount?: number
          business_profile: string
          created_at?: string
          description?: string | null
          gst_applicable?: boolean
          id?: string
          party_name?: string | null
          subscriber_id: string
          transaction_type: string
          updated_at?: string
        }
        Update: {
          accounting_head?: string | null
          amount?: number
          business_profile?: string
          created_at?: string
          description?: string | null
          gst_applicable?: boolean
          id?: string
          party_name?: string | null
          subscriber_id?: string
          transaction_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          business_profile: string
          created_at: string
          id: string
          updated_at: string
        }
        Insert: {
          business_profile: string
          created_at?: string
          id: string
          updated_at?: string
        }
        Update: {
          business_profile?: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
