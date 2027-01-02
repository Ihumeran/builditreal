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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activity_days: {
        Row: {
          day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          user_id: string
        }
        Update: {
          day?: string
          user_id?: string
        }
        Relationships: []
      }
      build_entries: {
        Row: {
          body: string
          created_at: string
          done: boolean
          file_path: string | null
          id: string
          kind: string
          project_id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          done?: boolean
          file_path?: string | null
          id?: string
          kind: string
          project_id: string
          title: string
          user_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          done?: boolean
          file_path?: string | null
          id?: string
          kind?: string
          project_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "build_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      build_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          id: string
          invited_email: string
          project_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          id?: string
          invited_email: string
          project_id: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          id?: string
          invited_email?: string
          project_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "build_invites_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      build_posts: {
        Row: {
          author_name: string
          body: string
          channel: string
          created_at: string
          id: string
          media_path: string | null
          project_id: string | null
          rescue: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body: string
          channel: string
          created_at?: string
          id?: string
          media_path?: string | null
          project_id?: string | null
          rescue?: boolean
          title: string
          user_id?: string
        }
        Update: {
          author_name?: string
          body?: string
          channel?: string
          created_at?: string
          id?: string
          media_path?: string | null
          project_id?: string | null
          rescue?: boolean
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "build_posts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      builder_challenges: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          kind: string
          project_id: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description: string
          id?: string
          kind?: string
          project_id?: string | null
          title: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          kind?: string
          project_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "builder_challenges_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      builder_follows: {
        Row: {
          following_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          following_id: string
          user_id?: string
        }
        Update: {
          following_id?: string
          user_id?: string
        }
        Relationships: []
      }
      builder_referrals: {
        Row: {
          invitee_id: string
          inviter_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          invitee_id: string
          inviter_id: string
          verified_at?: string | null
        }
        Update: {
          invitee_id?: string
          inviter_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      builder_settings: {
        Row: {
          bio: string
          building: string
          helps: string
          hibernate: boolean
          looking_for: string
          public_profile: boolean
          stack: string
          track: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bio?: string
          building?: string
          helps?: string
          hibernate?: boolean
          looking_for?: string
          public_profile?: boolean
          stack?: string
          track?: string
          user_id: string
        }
        Update: {
          bio?: string
          building?: string
          helps?: string
          hibernate?: boolean
          looking_for?: string
          public_profile?: boolean
          stack?: string
          track?: string
          user_id?: string
        }
        Relationships: []
      }
      builder_wallets: {
        Row: {
          balance: number
          plan: string
          referral_code: string
          trial_started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          plan?: string
          referral_code?: string
          trial_started_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          plan?: string
          referral_code?: string
          trial_started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          id: string
          issued_at: string
          project_id: string
          project_title: string
          recipient_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          issued_at?: string
          project_id: string
          project_title: string
          recipient_name?: string
          user_id: string
        }
        Update: {
          id?: string
          issued_at?: string
          project_id?: string
          project_title?: string
          recipient_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_events: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string
          refunded_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: string
          refunded_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          refunded_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      drop_jobs: {
        Row: {
          created_at: string
          error: string | null
          file_path: string | null
          id: string
          kind: string
          progress: number
          prompt: string
          provider_job_id: string | null
          refunded_at: string | null
          result: Json | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          file_path?: string | null
          id?: string
          kind: string
          progress?: number
          prompt: string
          provider_job_id?: string | null
          refunded_at?: string | null
          result?: Json | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          error?: string | null
          file_path?: string | null
          id?: string
          kind?: string
          progress?: number
          prompt?: string
          provider_job_id?: string | null
          refunded_at?: string | null
          result?: Json | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      drop_reservations: {
        Row: {
          created_at: string
          drop_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drop_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          drop_id?: string
          user_id?: string
        }
        Relationships: []
      }
      ecosystem_requests: {
        Row: {
          amount_usd: number | null
          created_at: string
          details: string
          id: string
          kind: string
          status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_usd?: number | null
          created_at?: string
          details: string
          id?: string
          kind: string
          status?: string
          title: string
          user_id?: string
        }
        Update: {
          amount_usd?: number | null
          created_at?: string
          details?: string
          id?: string
          kind?: string
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      free_ai_calls: {
        Row: {
          created_at: string
          id: string
          tool: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          tool: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tool?: string
          user_id?: string
        }
        Relationships: []
      }
      hackathons: {
        Row: {
          created_at: string
          ends_on: string
          format: string
          id: string
          name: string
          organizer: string
          prize: string
          starts_on: string | null
          tags: string[]
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_on: string
          format?: string
          id?: string
          name: string
          organizer: string
          prize?: string
          starts_on?: string | null
          tags?: string[]
          url: string
        }
        Update: {
          created_at?: string
          ends_on?: string
          format?: string
          id?: string
          name?: string
          organizer?: string
          prize?: string
          starts_on?: string | null
          tags?: string[]
          url?: string
        }
        Relationships: []
      }
      milestones: {
        Row: {
          created_at: string
          done: boolean
          done_at: string | null
          id: string
          position: number
          project_id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done?: boolean
          done_at?: string | null
          id?: string
          position?: number
          project_id: string
          title: string
          user_id?: string
        }
        Update: {
          created_at?: string
          done?: boolean
          done_at?: string | null
          id?: string
          position?: number
          project_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_waitlist: {
        Row: {
          created_at: string
          email: string | null
          id: string
          plan_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          plan_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          plan_id?: string
          user_id?: string
        }
        Relationships: []
      }
      post_votes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_votes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "build_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      problems: {
        Row: {
          category: string
          created_at: string
          difficulty: string
          id: string
          region: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          difficulty?: string
          id?: string
          region?: string
          summary: string
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          difficulty?: string
          id?: string
          region?: string
          summary?: string
          title?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_members: {
        Row: {
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          project_id: string
          user_id: string
        }
        Update: {
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          category: string
          created_at: string
          id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          title: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      signup_checks: {
        Row: {
          created_at: string
          device_hash: string
          id: string
          network_hash: string
          review_reason: string | null
          signals_hash: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_hash: string
          id?: string
          network_hash: string
          review_reason?: string | null
          signals_hash?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_hash?: string
          id?: string
          network_hash?: string
          review_reason?: string | null
          signals_hash?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_build_invite: { Args: { invite_token: string }; Returns: string }
      begin_drop_job: {
        Args: { job_kind: string; job_prompt: string }
        Returns: string
      }
      build_team: {
        Args: { build_id: string }
        Returns: {
          display_name: string
          is_owner: boolean
          user_id: string
        }[]
      }
      builder_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          bio: string
          building: string
          display_name: string
          helps: string
          looking_for: string
          stack: string
          user_id: string
        }[]
      }
      can_access_build: { Args: { build_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      initialize_builder: { Args: { ref_code?: string }; Returns: undefined }
      is_public_builder: { Args: { _user_id: string }; Returns: boolean }
      spend_builder_credit: { Args: { tool_name: string }; Returns: string }
      begin_free_ai_call: { Args: { tool_name: string }; Returns: undefined }
      refund_credit_event: { Args: { event_id: string }; Returns: boolean }
      refund_drop_job: { Args: { job_id: string }; Returns: boolean }
      post_kudos: {
        Args: Record<PropertyKey, never>
        Returns: {
          kudos: number
          post_id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
