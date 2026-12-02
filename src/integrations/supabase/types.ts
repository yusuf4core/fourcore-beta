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
      activity_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          label: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          label: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          label?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_emails: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      app_sessions: {
        Row: {
          active_on: string
          last_seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_on: string
          last_seen_at?: string
          user_id: string
        }
        Update: {
          active_on?: string
          last_seen_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_state: {
        Row: {
          state: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          state?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          state?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_state_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      beta_settings: {
        Row: {
          email_alerts_requested: boolean
          id: boolean
        }
        ComputedFields: never
        Insert: {
          email_alerts_requested?: boolean
          id?: boolean
        }
        Update: {
          email_alerts_requested?: boolean
          id?: boolean
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_members: {
        Row: {
          chat_id: string
          joined_at: string
          last_read_at: string
          left_at: string | null
          muted: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          joined_at?: string
          last_read_at?: string
          left_at?: string | null
          muted?: boolean
          user_id: string
        }
        Update: {
          chat_id?: string
          joined_at?: string
          last_read_at?: string
          left_at?: string | null
          muted?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_members_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chats: {
        Row: {
          created_at: string
          dm_key: string | null
          id: string
          kind: string
          squad_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dm_key?: string | null
          id?: string
          kind: string
          squad_id?: string | null
        }
        Update: {
          created_at?: string
          dm_key?: string | null
          id?: string
          kind?: string
          squad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chats_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: true
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_messages: {
        Row: {
          content: NonNullable<Json>
          conversation_id: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          conversation_id: string
          created_at?: string
          id: string
          role: string
          user_id: string
        }
        Update: {
          content?: NonNullable<Json>
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "coach_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_usage: {
        Row: {
          message_count: number
          usage_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          message_count?: number
          usage_on: string
          user_id: string
        }
        Update: {
          message_count?: number
          usage_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consents: {
        Row: {
          accepted_at: string
          health_accepted: boolean
          id: string
          marketing_accepted: boolean
          policy_version: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          health_accepted: boolean
          id?: string
          marketing_accepted?: boolean
          policy_version?: string
          user_id: string
        }
        Update: {
          accepted_at?: string
          health_accepted?: boolean
          id?: string
          marketing_accepted?: boolean
          policy_version?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_progress: {
        Row: {
          cores: NonNullable<Json>
          created_at: string
          energy_percent: number
          hydration_percent: number
          id: string
          perfect_day: boolean
          performance_percent: number
          progress_on: string
          recovery_percent: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cores?: NonNullable<Json>
          created_at?: string
          energy_percent?: number
          hydration_percent?: number
          id?: string
          perfect_day?: boolean
          performance_percent?: number
          progress_on: string
          recovery_percent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          cores?: NonNullable<Json>
          created_at?: string
          energy_percent?: number
          hydration_percent?: number
          id?: string
          perfect_day?: boolean
          performance_percent?: number
          progress_on?: string
          recovery_percent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      error_logs: {
        Row: {
          app_version: string | null
          created_at: string
          id: string
          message: string
          metadata: NonNullable<Json>
          screen_name: string | null
          stack: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          created_at?: string
          id?: string
          message: string
          metadata?: NonNullable<Json>
          screen_name?: string | null
          stack?: string | null
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          created_at?: string
          id?: string
          message?: string
          metadata?: NonNullable<Json>
          screen_name?: string | null
          stack?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "error_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          admin_reply: string | null
          app_version: string
          console_errors: NonNullable<Json>
          created_at: string
          device: NonNullable<Json>
          id: string
          issue_type: string | null
          kind: string
          message: string
          replied_at: string | null
          route: string | null
          screen_name: string
          screenshot_path: string | null
          status: string
          theme: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_reply?: string | null
          app_version: string
          console_errors?: NonNullable<Json>
          created_at?: string
          device?: NonNullable<Json>
          id?: string
          issue_type?: string | null
          kind?: string
          message: string
          replied_at?: string | null
          route?: string | null
          screen_name: string
          screenshot_path?: string | null
          status?: string
          theme?: string | null
          user_id: string
        }
        Update: {
          admin_reply?: string | null
          app_version?: string
          console_errors?: NonNullable<Json>
          created_at?: string
          device?: NonNullable<Json>
          id?: string
          issue_type?: string | null
          kind?: string
          message?: string
          replied_at?: string | null
          route?: string | null
          screen_name?: string
          screenshot_path?: string | null
          status?: string
          theme?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_logs: {
        Row: {
          brand: string | null
          created_at: string
          external_id: string | null
          id: string
          kind: string
          logged_at: string
          logged_on: string
          meal: string
          name: string
          nutrients: NonNullable<Json>
          quantity: number
          serving_label: string
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          created_at?: string
          external_id?: string | null
          id: string
          kind?: string
          logged_at?: string
          logged_on: string
          meal: string
          name: string
          nutrients?: NonNullable<Json>
          quantity?: number
          serving_label?: string
          source?: string
          user_id: string
        }
        Update: {
          brand?: string | null
          created_at?: string
          external_id?: string | null
          id?: string
          kind?: string
          logged_at?: string
          logged_on?: string
          meal?: string
          name?: string
          nutrients?: NonNullable<Json>
          quantity?: number
          serving_label?: string
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          responded_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_id_fkey"
            columns: ["addressee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      getting_started: {
        Row: {
          completed_at: string | null
          dismissed_at: string | null
          item_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          dismissed_at?: string | null
          item_key: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          dismissed_at?: string | null
          item_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "getting_started_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_badge_shares: {
        Row: {
          award_id: string
          created_at: string
          id: string
          image_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          award_id: string
          created_at?: string
          id: string
          image_path: string
          user_id: string
        }
        Update: {
          award_id?: string
          created_at?: string
          id?: string
          image_path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_badge_shares_award_id_fkey"
            columns: ["award_id"]
            isOneToOne: false
            referencedRelation: "group_leader_windows"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_badge_shares_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_invites: {
        Row: {
          created_at: string
          group_id: string
          id: string
          recipient_id: string
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          recipient_id: string
          sender_id: string
          status?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          recipient_id?: string
          sender_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_invites_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_invites_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_invites_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_leader_windows: {
        Row: {
          badge_number: number | null
          group_id: string
          group_name: string
          id: string
          seen_at: string | null
          window_end: string
          window_start: string
          winner_first_name: string | null
          winner_id: string | null
          xp: number
        }
        ComputedFields: never
        Insert: {
          badge_number?: number | null
          group_id: string
          group_name: string
          id?: string
          seen_at?: string | null
          window_end: string
          window_start: string
          winner_first_name?: string | null
          winner_id?: string | null
          xp?: number
        }
        Update: {
          badge_number?: number | null
          group_id?: string
          group_name?: string
          id?: string
          seen_at?: string | null
          window_end?: string
          window_start?: string
          winner_first_name?: string | null
          winner_id?: string | null
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "group_leader_windows_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_flags: {
        Row: {
          body: string
          category: string
          chat_id: string
          created_at: string
          id: string
          message_id: string | null
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category: string
          chat_id: string
          created_at?: string
          id?: string
          message_id?: string | null
          sender_id: string
          status?: string
        }
        Update: {
          body?: string
          category?: string
          chat_id?: string
          created_at?: string
          id?: string
          message_id?: string | null
          sender_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_flags_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_flags_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_flags_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          message_id: string
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          message_id: string
          reason: string
          reporter_id: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          message_id?: string
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          chat_id: string
          created_at: string
          deleted_at: string | null
          id: string
          kind: string
          masked: boolean
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          chat_id: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: string
          masked?: boolean
          sender_id: string
        }
        Update: {
          body?: string
          chat_id?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: string
          masked?: boolean
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_settings: {
        Row: {
          preferences: NonNullable<Json>
          quiet_hours: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          preferences?: NonNullable<Json>
          quiet_hours?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          preferences?: NonNullable<Json>
          quiet_hours?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          data: NonNullable<Json>
          id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          data?: NonNullable<Json>
          id: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_records: {
        Row: {
          achieved_on: string
          created_at: string
          estimated_max_kg: number | null
          exercise_id: string
          id: string
          reps: number | null
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          achieved_on: string
          created_at?: string
          estimated_max_kg?: number | null
          exercise_id: string
          id: string
          reps?: number | null
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          achieved_on?: string
          created_at?: string
          estimated_max_kg?: number | null
          exercise_id?: string
          id?: string
          reps?: number | null
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "personal_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      planned_sessions: {
        Row: {
          created_at: string
          day_id: string
          id: string
          plan: NonNullable<Json>
          scheduled_for: string
          session_time: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_id: string
          id: string
          plan?: NonNullable<Json>
          scheduled_for: string
          session_time?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          day_id?: string
          id?: string
          plan?: NonNullable<Json>
          scheduled_for?: string
          session_time?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "planned_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          date_of_birth: string | null
          display_name: string
          friend_code: string
          goal: string
          height_cm: number | null
          id: string
          invite_code: string
          messaging_enabled: boolean
          onboarding_complete: boolean
          social_enabled: boolean
          timezone: string
          training_days: number
          units: string
          updated_at: string
          usual_training_time: string
          weight_kg: number | null
          welcome_seen_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_of_birth?: string | null
          display_name?: string
          friend_code?: string
          goal?: string
          height_cm?: number | null
          id: string
          invite_code?: string
          messaging_enabled?: boolean
          onboarding_complete?: boolean
          social_enabled?: boolean
          timezone?: string
          training_days?: number
          units?: string
          updated_at?: string
          usual_training_time?: string
          weight_kg?: number | null
          welcome_seen_at?: string | null
        }
        Update: {
          created_at?: string
          date_of_birth?: string | null
          display_name?: string
          friend_code?: string
          goal?: string
          height_cm?: number | null
          id?: string
          invite_code?: string
          messaging_enabled?: boolean
          onboarding_complete?: boolean
          social_enabled?: boolean
          timezone?: string
          training_days?: number
          units?: string
          updated_at?: string
          usual_training_time?: string
          weight_kg?: number | null
          welcome_seen_at?: string | null
        }
        Relationships: []
      }
      quests: {
        Row: {
          active: boolean
          description: string
          key: string
          title: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          description: string
          key: string
          title: string
          xp: number
        }
        Update: {
          active?: boolean
          description?: string
          key?: string
          title?: string
          xp?: number
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reported_id: string
          reporter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reported_id: string
          reporter_id: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reported_id?: string
          reporter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reported_id_fkey"
            columns: ["reported_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_foods: {
        Row: {
          created_at: string
          food: NonNullable<Json>
          id: string
          list_kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          food: NonNullable<Json>
          id: string
          list_kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          food?: NonNullable<Json>
          id?: string
          list_kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_foods_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_meals: {
        Row: {
          created_at: string
          id: string
          items: NonNullable<Json>
          meal: string | null
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          items?: NonNullable<Json>
          meal?: string | null
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          meal?: string | null
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_meals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      squad_members: {
        Row: {
          joined_at: string
          squad_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          squad_id: string
          user_id: string
        }
        Update: {
          joined_at?: string
          squad_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "squad_members_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "squad_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      squads: {
        Row: {
          created_at: string
          created_by: string
          description: string
          icon_colour: string
          id: string
          invite_code: string
          leader_finalized_until: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          icon_colour?: string
          id?: string
          invite_code?: string
          leader_finalized_until?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          icon_colour?: string
          id?: string
          invite_code?: string
          leader_finalized_until?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "squads_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          award_count: number
          badge_key: string
          earned_at: string
          id: string
          label: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          award_count?: number
          badge_key: string
          earned_at?: string
          id: string
          label: string
          user_id: string
        }
        Update: {
          award_count?: number
          badge_key?: string
          earned_at?: string
          id?: string
          label?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_game: {
        Row: {
          current_streak: number
          freezes: number
          game: NonNullable<Json>
          last_activity_on: string | null
          level: number
          longest_streak: number
          updated_at: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          current_streak?: number
          freezes?: number
          game?: NonNullable<Json>
          last_activity_on?: string | null
          level?: number
          longest_streak?: number
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          current_streak?: number
          freezes?: number
          game?: NonNullable<Json>
          last_activity_on?: string | null
          level?: number
          longest_streak?: number
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_game_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_quests: {
        Row: {
          completed_at: string | null
          id: string
          progress: number
          quest_key: string
          target: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          id: string
          progress?: number
          quest_key: string
          target?: number
          user_id: string
        }
        Update: {
          completed_at?: string | null
          id?: string
          progress?: number
          quest_key?: string
          target?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_quests_quest_key_fkey"
            columns: ["quest_key"]
            isOneToOne: false
            referencedRelation: "quests"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "user_quests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
      user_settings: {
        Row: {
          settings: NonNullable<Json>
          simple_mode: boolean
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          settings?: NonNullable<Json>
          simple_mode?: boolean
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          settings?: NonNullable<Json>
          simple_mode?: boolean
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_suspensions: {
        Row: {
          created_at: string
          created_by: string | null
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          reason?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_suspensions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      water_logs: {
        Row: {
          amount_ml: number
          created_at: string
          id: string
          logged_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_ml: number
          created_at?: string
          id?: string
          logged_on: string
          user_id: string
        }
        Update: {
          amount_ml?: number
          created_at?: string
          id?: string
          logged_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "water_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sets: {
        Row: {
          completed: boolean
          created_at: string
          effort: number | null
          exercise_id: string
          id: string
          position: number
          reps: number | null
          set_number: number
          user_id: string
          weight_kg: number | null
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          created_at?: string
          effort?: number | null
          exercise_id: string
          id?: string
          position?: number
          reps?: number | null
          set_number?: number
          user_id: string
          weight_kg?: number | null
          workout_id: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          effort?: number | null
          exercise_id?: string
          id?: string
          position?: number
          reps?: number | null
          set_number?: number
          user_id?: string
          weight_kg?: number | null
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sets_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_shares: {
        Row: {
          created_at: string
          first_name: string
          id: string
          image_path: string | null
          invite_code: string | null
          kind: string
          stats: NonNullable<Json>
          title: string
          user_id: string
          workout_ref: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_name: string
          id: string
          image_path?: string | null
          invite_code?: string | null
          kind: string
          stats?: NonNullable<Json>
          title: string
          user_id: string
          workout_ref: string
        }
        Update: {
          created_at?: string
          first_name?: string
          id?: string
          image_path?: string | null
          invite_code?: string | null
          kind?: string
          stats?: NonNullable<Json>
          title?: string
          user_id?: string
          workout_ref?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_shares_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          completed_at: string | null
          created_at: string
          data: NonNullable<Json>
          day_id: string | null
          id: string
          notes: string | null
          programme_id: string | null
          readiness: NonNullable<Json>
          scheduled_for: string | null
          started_at: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          data?: NonNullable<Json>
          day_id?: string | null
          id: string
          notes?: string | null
          programme_id?: string | null
          readiness?: NonNullable<Json>
          scheduled_for?: string | null
          started_at?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          data?: NonNullable<Json>
          day_id?: string | null
          id?: string
          notes?: string | null
          programme_id?: string | null
          readiness?: NonNullable<Json>
          scheduled_for?: string | null
          started_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workouts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_events: {
        Row: {
          amount: number
          created_at: string
          event_key: string
          id: string
          label: string
          occurred_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          event_key: string
          id: string
          label: string
          occurred_on: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          event_key?: string
          id?: string
          label?: string
          occurred_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "xp_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      age_years: { Args: { _dob: string }; Returns: number }
      can_share_publicly: { Args: { _user_id: string }; Returns: boolean }
      consume_coach_message: {
        Args: Record<PropertyKey, never>
        Returns: {
          allowed: boolean
          remaining: number
          used: number
        }[]
      }
      create_group: {
        Args: { _colour?: string; _description?: string; _name: string }
        Returns: string
      }
      create_squad: {
        Args: { _name: string }
        Returns: {
          id: string
          invite_code: string
          name: string
        }[]
      }
      deliver_moderated_message: {
        Args: {
          _body: string
          _chat_id: string
          _kind: string
          _masked: boolean
          _sender: string
        }
        Returns: {
          limited: boolean
          message_id: string
        }[]
      }
      finalize_group_leaders: { Args: { _now?: string }; Returns: number }
      finalize_one_group: {
        Args: { _group: string; _now?: string }
        Returns: number
      }
      get_chat_people: {
        Args: { _chat_id: string }
        Returns: {
          first_name: string
          user_id: string
        }[]
      }
      get_friend_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          first_name: string
          friendship_id: string
          incoming: boolean
          status: string
          streak: number
          user_id: string
          weekly_xp: number
        }[]
      }
      get_groups_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_chats: {
        Args: Record<PropertyKey, never>
        Returns: {
          chat_id: string
          kind: string
          last_at: string
          last_body: string
          muted: boolean
          other_read_at: string
          other_user_id: string
          title: string
          unread: number
        }[]
      }
      get_public_group_badge: { Args: { _id: string }; Returns: Json }
      get_public_share: {
        Args: { _id: string }
        Returns: {
          created_at: string
          first_name: string
          id: string
          image_path: string
          invite_code: string
          kind: string
          stats: Json
          title: string
        }[]
      }
      get_social_activity: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          event_type: string
          first_name: string
          id: string
          label: string
          user_id: string
        }[]
      }
      get_squad_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          invite_code: string
          member_count: number
          name: string
        }[]
      }
      get_squad_members: {
        Args: { _squad_id: string }
        Returns: {
          first_name: string
          streak: number
          user_id: string
          weekly_xp: number
        }[]
      }
      group_window_start: { Args: { _at: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_blocked: { Args: { _a: string; _b: string }; Returns: boolean }
      is_chat_member: {
        Args: { _chat_id: string; _user_id: string }
        Returns: boolean
      }
      join_squad: {
        Args: { _code: string }
        Returns: {
          ok: boolean
          squad_id: string
          squad_name: string
        }[]
      }
      manage_group: {
        Args: {
          _action: string
          _colour?: string
          _description?: string
          _friend_code?: string
          _group: string
          _name?: string
          _person?: string
        }
        Returns: undefined
      }
      mark_group_award_seen: { Args: { _id: string }; Returns: undefined }
      open_dm: { Args: { _friend: string }; Returns: string }
      open_squad_chat: { Args: { _squad: string }; Returns: string }
      preview_friend_invite: {
        Args: { _code: string }
        Returns: {
          first_name: string
          valid: boolean
        }[]
      }
      recalculate_streak: { Args: { _user_id: string }; Returns: undefined }
      request_friend: {
        Args: { _code: string }
        Returns: {
          message: string
          ok: boolean
        }[]
      }
      respond_group_invite: {
        Args: { _accept: boolean; _invite: string }
        Returns: undefined
      }
      social_allowed: { Args: { _user_id: string }; Returns: boolean }
      weekly_xp: { Args: { _user_id: string }; Returns: number }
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
