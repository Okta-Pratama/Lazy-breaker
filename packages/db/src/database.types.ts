export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      activity_sessions: {
        Row: {
          active_seconds: number | null;
          activity_type_id: string;
          book_id: string | null;
          card_id: string | null;
          created_at: string;
          deleted_at: string | null;
          device_id: string | null;
          ended_at: string | null;
          focus_rating: number | null;
          id: string;
          idle_kept_seconds: number;
          idle_seconds: number;
          note: string | null;
          paused_seconds: number;
          source: string;
          space_id: string;
          started_at: string;
          updated_at: string;
          user_id: string;
          whiteboard_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          active_seconds?: number | null;
          activity_type_id: string;
          book_id?: string | null;
          card_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          device_id?: string | null;
          ended_at?: string | null;
          focus_rating?: number | null;
          id?: string;
          idle_kept_seconds?: number;
          idle_seconds?: number;
          note?: string | null;
          paused_seconds?: number;
          source?: string;
          space_id: string;
          started_at: string;
          updated_at?: string;
          user_id: string;
          whiteboard_id?: string | null;
        };
        Update: {
          active_seconds?: number | null;
          activity_type_id?: string;
          book_id?: string | null;
          card_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          device_id?: string | null;
          ended_at?: string | null;
          focus_rating?: number | null;
          id?: string;
          idle_kept_seconds?: number;
          idle_seconds?: number;
          note?: string | null;
          paused_seconds?: number;
          source?: string;
          space_id?: string;
          started_at?: string;
          updated_at?: string;
          user_id?: string;
          whiteboard_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'activity_sessions_activity_type_id_user_id_fkey';
            columns: ['activity_type_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'activity_types';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'activity_sessions_book_id_user_id_fkey';
            columns: ['book_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'books';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'activity_sessions_card_space_fkey';
            columns: ['card_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'cards';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'activity_sessions_device_id_user_id_fkey';
            columns: ['device_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'devices';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'activity_sessions_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activity_sessions_whiteboard_space_fkey';
            columns: ['whiteboard_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'whiteboards';
            referencedColumns: ['id', 'space_id'];
          },
        ];
      };
      activity_types: {
        Row: {
          color: string | null;
          created_at: string;
          deleted_at: string | null;
          icon: string | null;
          id: string;
          is_productive: boolean;
          name: string;
          position: number;
          slug: string;
          updated_at: string;
          user_id: string;
          weight: number;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          icon?: string | null;
          id?: string;
          is_productive?: boolean;
          name: string;
          position?: number;
          slug: string;
          updated_at?: string;
          user_id: string;
          weight?: number;
        };
        Update: {
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          icon?: string | null;
          id?: string;
          is_productive?: boolean;
          name?: string;
          position?: number;
          slug?: string;
          updated_at?: string;
          user_id?: string;
          weight?: number;
        };
        Relationships: [];
      };
      admin_actions: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          detail: NonNullable<Json>;
          id: string;
          target_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          detail?: NonNullable<Json>;
          id?: string;
          target_id?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          detail?: NonNullable<Json>;
          id?: string;
          target_id?: string | null;
        };
        Relationships: [];
      };
      app_admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      app_usage_daily: {
        Row: {
          app_id: string;
          blocked_count: number;
          created_at: string;
          device_id: string;
          foreground_seconds: number;
          id: string;
          is_limited: boolean;
          launches: number;
          updated_at: string;
          usage_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          app_id: string;
          blocked_count?: number;
          created_at?: string;
          device_id: string;
          foreground_seconds?: number;
          id?: string;
          is_limited?: boolean;
          launches?: number;
          updated_at?: string;
          usage_date: string;
          user_id: string;
        };
        Update: {
          app_id?: string;
          blocked_count?: number;
          created_at?: string;
          device_id?: string;
          foreground_seconds?: number;
          id?: string;
          is_limited?: boolean;
          launches?: number;
          updated_at?: string;
          usage_date?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'app_usage_daily_device_id_user_id_fkey';
            columns: ['device_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'devices';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      assistant_limits: {
        Row: {
          created_at: string;
          enabled: boolean;
          id: boolean;
          messages_per_day: number;
          money_access: string;
          monthly_budget_micros: number;
          photos_per_day: number;
          plans_access: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          enabled?: boolean;
          id?: boolean;
          messages_per_day?: number;
          money_access?: string;
          monthly_budget_micros?: number;
          photos_per_day?: number;
          plans_access?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          enabled?: boolean;
          id?: boolean;
          messages_per_day?: number;
          money_access?: string;
          monthly_budget_micros?: number;
          photos_per_day?: number;
          plans_access?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      assistant_quotas: {
        Row: {
          created_at: string;
          messages_per_day: number;
          photos_per_day: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          messages_per_day: number;
          photos_per_day: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          messages_per_day?: number;
          photos_per_day?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      assistant_usage: {
        Row: {
          cost_micros: number;
          created_at: string;
          messages: number;
          photos: number;
          updated_at: string;
          usage_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cost_micros?: number;
          created_at?: string;
          messages?: number;
          photos?: number;
          updated_at?: string;
          usage_date: string;
          user_id: string;
        };
        Update: {
          cost_micros?: number;
          created_at?: string;
          messages?: number;
          photos?: number;
          updated_at?: string;
          usage_date?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      board_columns: {
        Row: {
          board_id: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          is_done_column: boolean;
          position: number;
          space_id: string;
          title: string;
          updated_at: string;
          user_id: string;
          wip_limit: number | null;
        };
        ComputedFields: never;
        Insert: {
          board_id: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_done_column?: boolean;
          position?: number;
          space_id: string;
          title: string;
          updated_at?: string;
          user_id: string;
          wip_limit?: number | null;
        };
        Update: {
          board_id?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_done_column?: boolean;
          position?: number;
          space_id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
          wip_limit?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'board_columns_board_space_fkey';
            columns: ['board_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'boards';
            referencedColumns: ['id', 'space_id'];
          },
        ];
      };
      boards: {
        Row: {
          color: string | null;
          created_at: string;
          deleted_at: string | null;
          description: string | null;
          id: string;
          is_archived: boolean;
          position: number;
          space_id: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          id?: string;
          is_archived?: boolean;
          position?: number;
          space_id: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          id?: string;
          is_archived?: boolean;
          position?: number;
          space_id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'boards_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      book_annotations: {
        Row: {
          book_id: string;
          color: string | null;
          created_at: string;
          deleted_at: string | null;
          excerpt: string | null;
          id: string;
          kind: string;
          location: string;
          note: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          book_id: string;
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          excerpt?: string | null;
          id?: string;
          kind: string;
          location: string;
          note?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          book_id?: string;
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          excerpt?: string | null;
          id?: string;
          kind?: string;
          location?: string;
          note?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'book_annotations_book_id_user_id_fkey';
            columns: ['book_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'books';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      book_catalog: {
        Row: {
          author: string | null;
          cover_path: string | null;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          file_path: string;
          file_size_bytes: number;
          format: string;
          id: string;
          language: string;
          title: string;
          total_pages: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author?: string | null;
          cover_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          file_path: string;
          file_size_bytes: number;
          format?: string;
          id?: string;
          language?: string;
          title: string;
          total_pages?: number | null;
          updated_at?: string;
        };
        Update: {
          author?: string | null;
          cover_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          file_path?: string;
          file_size_bytes?: number;
          format?: string;
          id?: string;
          language?: string;
          title?: string;
          total_pages?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      books: {
        Row: {
          author: string | null;
          catalog_id: string;
          cover_path: string | null;
          created_at: string;
          deleted_at: string | null;
          file_path: string;
          file_size_bytes: number | null;
          format: string;
          id: string;
          language: string;
          source: string;
          title: string;
          total_pages: number | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          author?: string | null;
          catalog_id: string;
          cover_path?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          file_path: string;
          file_size_bytes?: number | null;
          format: string;
          id?: string;
          language?: string;
          source?: string;
          title: string;
          total_pages?: number | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          author?: string | null;
          catalog_id?: string;
          cover_path?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          file_path?: string;
          file_size_bytes?: number | null;
          format?: string;
          id?: string;
          language?: string;
          source?: string;
          title?: string;
          total_pages?: number | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'books_catalog_id_fkey';
            columns: ['catalog_id'];
            isOneToOne: false;
            referencedRelation: 'book_catalog';
            referencedColumns: ['id'];
          },
        ];
      };
      card_attachments: {
        Row: {
          card_id: string;
          created_at: string;
          deleted_at: string | null;
          file_path: string | null;
          id: string;
          mime_type: string | null;
          name: string;
          size_bytes: number | null;
          space_id: string;
          updated_at: string;
          url: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          card_id: string;
          created_at?: string;
          deleted_at?: string | null;
          file_path?: string | null;
          id?: string;
          mime_type?: string | null;
          name: string;
          size_bytes?: number | null;
          space_id: string;
          updated_at?: string;
          url?: string | null;
          user_id: string;
        };
        Update: {
          card_id?: string;
          created_at?: string;
          deleted_at?: string | null;
          file_path?: string | null;
          id?: string;
          mime_type?: string | null;
          name?: string;
          size_bytes?: number | null;
          space_id?: string;
          updated_at?: string;
          url?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'card_attachments_card_id_space_id_fkey';
            columns: ['card_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'cards';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'card_attachments_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      card_comments: {
        Row: {
          body: string;
          card_id: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          mentions: string[];
          space_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          card_id: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          mentions?: string[];
          space_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: string;
          card_id?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          mentions?: string[];
          space_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'card_comments_card_id_space_id_fkey';
            columns: ['card_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'cards';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'card_comments_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      cards: {
        Row: {
          activity_type_id: string | null;
          assignee_id: string | null;
          board_id: string;
          checklist: NonNullable<Json>;
          column_id: string;
          completed_at: string | null;
          created_at: string;
          deleted_at: string | null;
          description: string | null;
          due_at: string | null;
          estimate_minutes: number | null;
          id: string;
          labels: string[];
          linked_book_id: string | null;
          linked_whiteboard_frame_id: string | null;
          linked_whiteboard_id: string | null;
          position: number;
          priority: number;
          space_id: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_type_id?: string | null;
          assignee_id?: string | null;
          board_id: string;
          checklist?: NonNullable<Json>;
          column_id: string;
          completed_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          due_at?: string | null;
          estimate_minutes?: number | null;
          id?: string;
          labels?: string[];
          linked_book_id?: string | null;
          linked_whiteboard_frame_id?: string | null;
          linked_whiteboard_id?: string | null;
          position?: number;
          priority?: number;
          space_id: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          activity_type_id?: string | null;
          assignee_id?: string | null;
          board_id?: string;
          checklist?: NonNullable<Json>;
          column_id?: string;
          completed_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          due_at?: string | null;
          estimate_minutes?: number | null;
          id?: string;
          labels?: string[];
          linked_book_id?: string | null;
          linked_whiteboard_frame_id?: string | null;
          linked_whiteboard_id?: string | null;
          position?: number;
          priority?: number;
          space_id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'cards_activity_type_id_user_id_fkey';
            columns: ['activity_type_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'activity_types';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'cards_assignee_member_fkey';
            columns: ['space_id', 'assignee_id'];
            isOneToOne: false;
            referencedRelation: 'space_members';
            referencedColumns: ['space_id', 'user_id'];
          },
          {
            foreignKeyName: 'cards_board_space_fkey';
            columns: ['board_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'boards';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'cards_column_space_fkey';
            columns: ['column_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'board_columns';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'cards_linked_book_id_user_id_fkey';
            columns: ['linked_book_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'books';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'cards_linked_whiteboard_frame_space_fkey';
            columns: ['linked_whiteboard_frame_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'whiteboard_frames';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'cards_linked_whiteboard_space_fkey';
            columns: ['linked_whiteboard_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'whiteboards';
            referencedColumns: ['id', 'space_id'];
          },
        ];
      };
      checkins: {
        Row: {
          checked_at: string;
          created_at: string;
          deleted_at: string | null;
          event_id: string | null;
          id: string;
          note: string | null;
          occurrence_date: string;
          prayer: string | null;
          source: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          checked_at?: string;
          created_at?: string;
          deleted_at?: string | null;
          event_id?: string | null;
          id?: string;
          note?: string | null;
          occurrence_date: string;
          prayer?: string | null;
          source: string;
          status: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          checked_at?: string;
          created_at?: string;
          deleted_at?: string | null;
          event_id?: string | null;
          id?: string;
          note?: string | null;
          occurrence_date?: string;
          prayer?: string | null;
          source?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'checkins_event_id_user_id_fkey';
            columns: ['event_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      coach_reports: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          id: string;
          metrics: NonNullable<Json>;
          model: string | null;
          patterns: NonNullable<Json>;
          period_end: string;
          period_start: string;
          status: string;
          suggested_base_quota_minutes: number | null;
          suggestions: NonNullable<Json>;
          summary: string;
          updated_at: string;
          user_id: string;
          wins: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          metrics: NonNullable<Json>;
          model?: string | null;
          patterns?: NonNullable<Json>;
          period_end: string;
          period_start: string;
          status?: string;
          suggested_base_quota_minutes?: number | null;
          suggestions?: NonNullable<Json>;
          summary: string;
          updated_at?: string;
          user_id: string;
          wins?: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          metrics?: NonNullable<Json>;
          model?: string | null;
          patterns?: NonNullable<Json>;
          period_end?: string;
          period_start?: string;
          status?: string;
          suggested_base_quota_minutes?: number | null;
          suggestions?: NonNullable<Json>;
          summary?: string;
          updated_at?: string;
          user_id?: string;
          wins?: NonNullable<Json>;
        };
        Relationships: [];
      };
      design_components: {
        Row: {
          content: NonNullable<Json>;
          created_at: string;
          deleted_at: string | null;
          id: string;
          name: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content: NonNullable<Json>;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          content?: NonNullable<Json>;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      devices: {
        Row: {
          app_version: string | null;
          capabilities: NonNullable<Json>;
          created_at: string;
          deleted_at: string | null;
          id: string;
          last_seen_at: string | null;
          name: string;
          os_version: string | null;
          platform: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          app_version?: string | null;
          capabilities?: NonNullable<Json>;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          last_seen_at?: string | null;
          name: string;
          os_version?: string | null;
          platform: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          app_version?: string | null;
          capabilities?: NonNullable<Json>;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          last_seen_at?: string | null;
          name?: string;
          os_version?: string | null;
          platform?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      event_exceptions: {
        Row: {
          action: string;
          created_at: string;
          deleted_at: string | null;
          event_id: string;
          id: string;
          new_duration_minutes: number | null;
          new_start_time: string | null;
          note: string | null;
          occurrence_date: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          created_at?: string;
          deleted_at?: string | null;
          event_id: string;
          id?: string;
          new_duration_minutes?: number | null;
          new_start_time?: string | null;
          note?: string | null;
          occurrence_date: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          action?: string;
          created_at?: string;
          deleted_at?: string | null;
          event_id?: string;
          id?: string;
          new_duration_minutes?: number | null;
          new_start_time?: string | null;
          note?: string | null;
          occurrence_date?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'event_exceptions_event_id_user_id_fkey';
            columns: ['event_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      events: {
        Row: {
          all_day: boolean;
          anchor_event_id: string | null;
          anchor_offset_minutes: number | null;
          category: string;
          chain_order: number | null;
          color: string | null;
          created_at: string;
          deleted_at: string | null;
          description: string | null;
          duration_minutes: number;
          guard_mode: string;
          icon: string | null;
          id: string;
          is_active: boolean;
          kind: string;
          location: string | null;
          priority: number;
          reminder_offsets: number[];
          rrule: string | null;
          start_date: string;
          start_time: string | null;
          timezone: string;
          title: string;
          until_date: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          all_day?: boolean;
          anchor_event_id?: string | null;
          anchor_offset_minutes?: number | null;
          category?: string;
          chain_order?: number | null;
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          duration_minutes?: number;
          guard_mode?: string;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          kind: string;
          location?: string | null;
          priority?: number;
          reminder_offsets?: number[];
          rrule?: string | null;
          start_date: string;
          start_time?: string | null;
          timezone?: string;
          title: string;
          until_date?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          all_day?: boolean;
          anchor_event_id?: string | null;
          anchor_offset_minutes?: number | null;
          category?: string;
          chain_order?: number | null;
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          duration_minutes?: number;
          guard_mode?: string;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          kind?: string;
          location?: string | null;
          priority?: number;
          reminder_offsets?: number[];
          rrule?: string | null;
          start_date?: string;
          start_time?: string | null;
          timezone?: string;
          title?: string;
          until_date?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'events_anchor_event_id_user_id_fkey';
            columns: ['anchor_event_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      finance_expenses: {
        Row: {
          amount: number;
          created_at: string;
          deleted_at: string | null;
          id: string;
          note: string | null;
          pocket_id: string;
          spent_at: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          note?: string | null;
          pocket_id: string;
          spent_at: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          note?: string | null;
          pocket_id?: string;
          spent_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'finance_expenses_pocket_id_user_id_fkey';
            columns: ['pocket_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'finance_pockets';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      finance_goals: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          due_date: string | null;
          id: string;
          is_done: boolean;
          name: string;
          target_amount: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          due_date?: string | null;
          id?: string;
          is_done?: boolean;
          name: string;
          target_amount: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          due_date?: string | null;
          id?: string;
          is_done?: boolean;
          name?: string;
          target_amount?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      finance_incomes: {
        Row: {
          allocation: NonNullable<Json>;
          amount: number;
          created_at: string;
          deleted_at: string | null;
          id: string;
          kind: string;
          note: string | null;
          period_start: string;
          received_on: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          allocation?: NonNullable<Json>;
          amount: number;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          kind: string;
          note?: string | null;
          period_start: string;
          received_on: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          allocation?: NonNullable<Json>;
          amount?: number;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          kind?: string;
          note?: string | null;
          period_start?: string;
          received_on?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      finance_pockets: {
        Row: {
          color: string | null;
          created_at: string;
          deleted_at: string | null;
          due_day: number | null;
          id: string;
          is_archived: boolean;
          is_daily: boolean;
          name: string;
          parent_id: string | null;
          priority: number;
          rollover: string;
          rollover_goal_id: string | null;
          rule: string;
          rule_value: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          due_day?: number | null;
          id?: string;
          is_archived?: boolean;
          is_daily?: boolean;
          name: string;
          parent_id?: string | null;
          priority?: number;
          rollover?: string;
          rollover_goal_id?: string | null;
          rule: string;
          rule_value?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          due_day?: number | null;
          id?: string;
          is_archived?: boolean;
          is_daily?: boolean;
          name?: string;
          parent_id?: string | null;
          priority?: number;
          rollover?: string;
          rollover_goal_id?: string | null;
          rule?: string;
          rule_value?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'finance_pockets_parent_id_user_id_fkey';
            columns: ['parent_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'finance_pockets';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'finance_pockets_rollover_goal_id_user_id_fkey';
            columns: ['rollover_goal_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'finance_goals';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      finance_transfers: {
        Row: {
          amount: number;
          created_at: string;
          deleted_at: string | null;
          from_pocket_id: string | null;
          id: string;
          kind: string;
          note: string | null;
          period_start: string;
          to_goal_id: string | null;
          to_pocket_id: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          deleted_at?: string | null;
          from_pocket_id?: string | null;
          id?: string;
          kind: string;
          note?: string | null;
          period_start: string;
          to_goal_id?: string | null;
          to_pocket_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          deleted_at?: string | null;
          from_pocket_id?: string | null;
          id?: string;
          kind?: string;
          note?: string | null;
          period_start?: string;
          to_goal_id?: string | null;
          to_pocket_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'finance_transfers_from_pocket_id_user_id_fkey';
            columns: ['from_pocket_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'finance_pockets';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'finance_transfers_to_goal_id_user_id_fkey';
            columns: ['to_goal_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'finance_goals';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'finance_transfers_to_pocket_id_user_id_fkey';
            columns: ['to_pocket_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'finance_pockets';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      goals: {
        Row: {
          activity_type_id: string | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          is_active: boolean;
          period: string;
          target_minutes: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_type_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_active?: boolean;
          period: string;
          target_minutes: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          activity_type_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_active?: boolean;
          period?: string;
          target_minutes?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'goals_activity_type_id_user_id_fkey';
            columns: ['activity_type_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'activity_types';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      guard_apps: {
        Row: {
          app_id: string;
          category: string;
          created_at: string;
          daily_cap_minutes: number | null;
          deleted_at: string | null;
          device_id: string;
          display_name: string;
          id: string;
          is_limited: boolean;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          app_id: string;
          category?: string;
          created_at?: string;
          daily_cap_minutes?: number | null;
          deleted_at?: string | null;
          device_id: string;
          display_name: string;
          id?: string;
          is_limited?: boolean;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          app_id?: string;
          category?: string;
          created_at?: string;
          daily_cap_minutes?: number | null;
          deleted_at?: string | null;
          device_id?: string;
          display_name?: string;
          id?: string;
          is_limited?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'guard_apps_device_id_user_id_fkey';
            columns: ['device_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'devices';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      guard_events: {
        Row: {
          app_id: string | null;
          created_at: string;
          details: NonNullable<Json>;
          device_id: string;
          id: string;
          kind: string;
          occurred_at: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          app_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          device_id: string;
          id?: string;
          kind: string;
          occurred_at: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          app_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          device_id?: string;
          id?: string;
          kind?: string;
          occurred_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'guard_events_device_id_user_id_fkey';
            columns: ['device_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'devices';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      notebook_pages: {
        Row: {
          chapter: string | null;
          content: NonNullable<Json>;
          created_at: string;
          deleted_at: string | null;
          id: string;
          notebook_id: string;
          plain_text: string;
          position: number;
          space_id: string;
          title: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          chapter?: string | null;
          content?: NonNullable<Json>;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          notebook_id: string;
          plain_text?: string;
          position?: number;
          space_id: string;
          title?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          chapter?: string | null;
          content?: NonNullable<Json>;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          notebook_id?: string;
          plain_text?: string;
          position?: number;
          space_id?: string;
          title?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notebook_pages_notebook_id_space_id_fkey';
            columns: ['notebook_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'notebooks';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'notebook_pages_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      notebooks: {
        Row: {
          cover: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          linked_event_id: string | null;
          linked_meeting_id: string | null;
          space_id: string;
          template: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cover?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          linked_event_id?: string | null;
          linked_meeting_id?: string | null;
          space_id: string;
          template?: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          cover?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          linked_event_id?: string | null;
          linked_meeting_id?: string | null;
          space_id?: string;
          template?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notebooks_linked_event_id_user_id_fkey';
            columns: ['linked_event_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'notebooks_linked_meeting_id_space_id_fkey';
            columns: ['linked_meeting_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'space_meetings';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'notebooks_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          bio: string | null;
          city: string | null;
          cover: string;
          created_at: string;
          day_start_time: string;
          display_name: string | null;
          headline: string | null;
          id: string;
          latitude: number | null;
          locale: string;
          longitude: number | null;
          onboarding_completed: boolean;
          show_stats: boolean;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          bio?: string | null;
          city?: string | null;
          cover?: string;
          created_at?: string;
          day_start_time?: string;
          display_name?: string | null;
          headline?: string | null;
          id: string;
          latitude?: number | null;
          locale?: string;
          longitude?: number | null;
          onboarding_completed?: boolean;
          show_stats?: boolean;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          avatar_path?: string | null;
          bio?: string | null;
          city?: string | null;
          cover?: string;
          created_at?: string;
          day_start_time?: string;
          display_name?: string | null;
          headline?: string | null;
          id?: string;
          latitude?: number | null;
          locale?: string;
          longitude?: number | null;
          onboarding_completed?: boolean;
          show_stats?: boolean;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      quota_ledger: {
        Row: {
          created_at: string;
          created_by: string;
          deleted_at: string | null;
          delta_minutes: number;
          id: string;
          ledger_date: string;
          note: string | null;
          reason: string;
          ref_id: string | null;
          ref_table: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          deleted_at?: string | null;
          delta_minutes: number;
          id?: string;
          ledger_date: string;
          note?: string | null;
          reason: string;
          ref_id?: string | null;
          ref_table?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          deleted_at?: string | null;
          delta_minutes?: number;
          id?: string;
          ledger_date?: string;
          note?: string | null;
          reason?: string;
          ref_id?: string | null;
          ref_table?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      reading_progress: {
        Row: {
          book_id: string;
          created_at: string;
          deleted_at: string | null;
          device_id: string | null;
          finished_at: string | null;
          id: string;
          last_read_at: string | null;
          location: string | null;
          percent: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          book_id: string;
          created_at?: string;
          deleted_at?: string | null;
          device_id?: string | null;
          finished_at?: string | null;
          id?: string;
          last_read_at?: string | null;
          location?: string | null;
          percent?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          book_id?: string;
          created_at?: string;
          deleted_at?: string | null;
          device_id?: string | null;
          finished_at?: string | null;
          id?: string;
          last_read_at?: string | null;
          location?: string | null;
          percent?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reading_progress_book_id_user_id_fkey';
            columns: ['book_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'books';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'reading_progress_device_fk';
            columns: ['device_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'devices';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      space_activity: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          payload: NonNullable<Json>;
          ref_id: string | null;
          ref_table: string;
          space_id: string;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: string;
          payload?: NonNullable<Json>;
          ref_id?: string | null;
          ref_table: string;
          space_id: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          payload?: NonNullable<Json>;
          ref_id?: string | null;
          ref_table?: string;
          space_id?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'space_activity_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      space_invites: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          email: string | null;
          expires_at: string;
          id: string;
          max_uses: number | null;
          revoked_at: string | null;
          role: string;
          space_id: string;
          token_hash: string;
          updated_at: string;
          used_count: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          email?: string | null;
          expires_at: string;
          id?: string;
          max_uses?: number | null;
          revoked_at?: string | null;
          role: string;
          space_id: string;
          token_hash: string;
          updated_at?: string;
          used_count?: number;
          user_id: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          email?: string | null;
          expires_at?: string;
          id?: string;
          max_uses?: number | null;
          revoked_at?: string | null;
          role?: string;
          space_id?: string;
          token_hash?: string;
          updated_at?: string;
          used_count?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'space_invites_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      space_meeting_replies: {
        Row: {
          answer: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          meeting_id: string;
          space_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answer: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          meeting_id: string;
          space_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          answer?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          meeting_id?: string;
          space_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'space_meeting_replies_meeting_id_space_id_fkey';
            columns: ['meeting_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'space_meetings';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'space_meeting_replies_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      space_meetings: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          duration_minutes: number;
          id: string;
          link: string | null;
          location: string | null;
          rrule: string | null;
          space_id: string;
          start_date: string;
          start_time: string;
          timezone: string;
          title: string;
          until_date: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          duration_minutes?: number;
          id?: string;
          link?: string | null;
          location?: string | null;
          rrule?: string | null;
          space_id: string;
          start_date: string;
          start_time: string;
          timezone?: string;
          title: string;
          until_date?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          duration_minutes?: number;
          id?: string;
          link?: string | null;
          location?: string | null;
          rrule?: string | null;
          space_id?: string;
          start_date?: string;
          start_time?: string;
          timezone?: string;
          title?: string;
          until_date?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'space_meetings_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      space_members: {
        Row: {
          consented_at: string | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          joined_at: string;
          role: string;
          space_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          consented_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          joined_at?: string;
          role: string;
          space_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          consented_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          joined_at?: string;
          role?: string;
          space_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'space_members_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      space_money: {
        Row: {
          amount: number;
          card_id: string | null;
          created_at: string;
          deleted_at: string | null;
          entry_date: string;
          id: string;
          kind: string;
          note: string | null;
          project_id: string | null;
          receipt_name: string | null;
          receipt_path: string | null;
          receipt_type: string | null;
          space_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          card_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          entry_date: string;
          id?: string;
          kind: string;
          note?: string | null;
          project_id?: string | null;
          receipt_name?: string | null;
          receipt_path?: string | null;
          receipt_type?: string | null;
          space_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          card_id?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          entry_date?: string;
          id?: string;
          kind?: string;
          note?: string | null;
          project_id?: string | null;
          receipt_name?: string | null;
          receipt_path?: string | null;
          receipt_type?: string | null;
          space_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'space_money_card_id_space_id_fkey';
            columns: ['card_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'cards';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'space_money_project_id_space_id_fkey';
            columns: ['project_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'space_projects';
            referencedColumns: ['id', 'space_id'];
          },
          {
            foreignKeyName: 'space_money_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      space_projects: {
        Row: {
          budget: number | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          name: string;
          space_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          budget?: number | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name: string;
          space_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          budget?: number | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name?: string;
          space_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'space_projects_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
      spaces: {
        Row: {
          color: string | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          kind: string;
          name: string;
          settings: NonNullable<Json>;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          kind: string;
          name: string;
          settings?: NonNullable<Json>;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          color?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          kind?: string;
          name?: string;
          settings?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          assistant: NonNullable<Json>;
          coach: NonNullable<Json>;
          created_at: string;
          finance: NonNullable<Json>;
          guard: NonNullable<Json>;
          productivity: NonNullable<Json>;
          schedule: NonNullable<Json>;
          ui: NonNullable<Json>;
          updated_at: string;
          user_id: string;
          wakeup: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          assistant?: NonNullable<Json>;
          coach?: NonNullable<Json>;
          created_at?: string;
          finance?: NonNullable<Json>;
          guard?: NonNullable<Json>;
          productivity?: NonNullable<Json>;
          schedule?: NonNullable<Json>;
          ui?: NonNullable<Json>;
          updated_at?: string;
          user_id: string;
          wakeup?: NonNullable<Json>;
        };
        Update: {
          assistant?: NonNullable<Json>;
          coach?: NonNullable<Json>;
          created_at?: string;
          finance?: NonNullable<Json>;
          guard?: NonNullable<Json>;
          productivity?: NonNullable<Json>;
          schedule?: NonNullable<Json>;
          ui?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
          wakeup?: NonNullable<Json>;
        };
        Relationships: [];
      };
      wake_alarms: {
        Row: {
          alarm_time: string | null;
          challenge_mode: string;
          challenges: NonNullable<Json>;
          created_at: string;
          deleted_at: string | null;
          device_id: string | null;
          id: string;
          is_enabled: boolean;
          label: string;
          linked_anchor: string | null;
          linked_event_id: string | null;
          linked_prayer: string | null;
          max_ring_minutes: number;
          offset_minutes: number;
          once_date: string | null;
          ramp_seconds: number;
          repeat_days: number[];
          snooze_max: number;
          snooze_minutes: number;
          sound: string;
          time_mode: string;
          updated_at: string;
          user_id: string;
          vibrate: boolean;
          volume_percent: number;
        };
        ComputedFields: never;
        Insert: {
          alarm_time?: string | null;
          challenge_mode?: string;
          challenges?: NonNullable<Json>;
          created_at?: string;
          deleted_at?: string | null;
          device_id?: string | null;
          id?: string;
          is_enabled?: boolean;
          label?: string;
          linked_anchor?: string | null;
          linked_event_id?: string | null;
          linked_prayer?: string | null;
          max_ring_minutes?: number;
          offset_minutes?: number;
          once_date?: string | null;
          ramp_seconds?: number;
          repeat_days?: number[];
          snooze_max?: number;
          snooze_minutes?: number;
          sound?: string;
          time_mode?: string;
          updated_at?: string;
          user_id: string;
          vibrate?: boolean;
          volume_percent?: number;
        };
        Update: {
          alarm_time?: string | null;
          challenge_mode?: string;
          challenges?: NonNullable<Json>;
          created_at?: string;
          deleted_at?: string | null;
          device_id?: string | null;
          id?: string;
          is_enabled?: boolean;
          label?: string;
          linked_anchor?: string | null;
          linked_event_id?: string | null;
          linked_prayer?: string | null;
          max_ring_minutes?: number;
          offset_minutes?: number;
          once_date?: string | null;
          ramp_seconds?: number;
          repeat_days?: number[];
          snooze_max?: number;
          snooze_minutes?: number;
          sound?: string;
          time_mode?: string;
          updated_at?: string;
          user_id?: string;
          vibrate?: boolean;
          volume_percent?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'wake_alarms_device_id_user_id_fkey';
            columns: ['device_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'devices';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'wake_alarms_linked_event_id_user_id_fkey';
            columns: ['linked_event_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      wake_logs: {
        Row: {
          alarm_id: string | null;
          challenge_results: NonNullable<Json>;
          created_at: string;
          device_id: string | null;
          dismissed_at: string | null;
          dismissed_by: string | null;
          id: string;
          rang_at: string | null;
          scheduled_for: string;
          snooze_count: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          alarm_id?: string | null;
          challenge_results?: NonNullable<Json>;
          created_at?: string;
          device_id?: string | null;
          dismissed_at?: string | null;
          dismissed_by?: string | null;
          id?: string;
          rang_at?: string | null;
          scheduled_for: string;
          snooze_count?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          alarm_id?: string | null;
          challenge_results?: NonNullable<Json>;
          created_at?: string;
          device_id?: string | null;
          dismissed_at?: string | null;
          dismissed_by?: string | null;
          id?: string;
          rang_at?: string | null;
          scheduled_for?: string;
          snooze_count?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'wake_logs_alarm_id_user_id_fkey';
            columns: ['alarm_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'wake_alarms';
            referencedColumns: ['id', 'user_id'];
          },
          {
            foreignKeyName: 'wake_logs_device_id_user_id_fkey';
            columns: ['device_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'devices';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      whiteboard_files: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          excalidraw_file_id: string;
          id: string;
          mime_type: string;
          size_bytes: number | null;
          space_id: string;
          storage_path: string;
          updated_at: string;
          user_id: string;
          whiteboard_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          excalidraw_file_id: string;
          id?: string;
          mime_type: string;
          size_bytes?: number | null;
          space_id: string;
          storage_path: string;
          updated_at?: string;
          user_id: string;
          whiteboard_id: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          excalidraw_file_id?: string;
          id?: string;
          mime_type?: string;
          size_bytes?: number | null;
          space_id?: string;
          storage_path?: string;
          updated_at?: string;
          user_id?: string;
          whiteboard_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'whiteboard_files_whiteboard_space_fkey';
            columns: ['whiteboard_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'whiteboards';
            referencedColumns: ['id', 'space_id'];
          },
        ];
      };
      whiteboard_frames: {
        Row: {
          content_hash: string;
          created_at: string;
          deleted_at: string | null;
          element_id: string;
          height: number;
          id: string;
          image_dark_path: string | null;
          image_path: string | null;
          name: string;
          removed_at: string | null;
          scene_version: number;
          space_id: string;
          updated_at: string;
          user_id: string;
          whiteboard_id: string;
          width: number;
        };
        ComputedFields: never;
        Insert: {
          content_hash?: string;
          created_at?: string;
          deleted_at?: string | null;
          element_id: string;
          height?: number;
          id?: string;
          image_dark_path?: string | null;
          image_path?: string | null;
          name?: string;
          removed_at?: string | null;
          scene_version?: number;
          space_id: string;
          updated_at?: string;
          user_id: string;
          whiteboard_id: string;
          width?: number;
        };
        Update: {
          content_hash?: string;
          created_at?: string;
          deleted_at?: string | null;
          element_id?: string;
          height?: number;
          id?: string;
          image_dark_path?: string | null;
          image_path?: string | null;
          name?: string;
          removed_at?: string | null;
          scene_version?: number;
          space_id?: string;
          updated_at?: string;
          user_id?: string;
          whiteboard_id?: string;
          width?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'whiteboard_frames_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'whiteboard_frames_whiteboard_id_space_id_fkey';
            columns: ['whiteboard_id', 'space_id'];
            isOneToOne: false;
            referencedRelation: 'whiteboards';
            referencedColumns: ['id', 'space_id'];
          },
        ];
      };
      whiteboards: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          id: string;
          is_pinned: boolean;
          lock_expires_at: string | null;
          lock_user_id: string | null;
          scene: NonNullable<Json>;
          scene_path: string | null;
          space_id: string;
          template: string | null;
          thumbnail_path: string | null;
          title: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_pinned?: boolean;
          lock_expires_at?: string | null;
          lock_user_id?: string | null;
          scene?: NonNullable<Json>;
          scene_path?: string | null;
          space_id: string;
          template?: string | null;
          thumbnail_path?: string | null;
          title?: string;
          updated_at?: string;
          user_id: string;
          version?: number;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_pinned?: boolean;
          lock_expires_at?: string | null;
          lock_user_id?: string | null;
          scene?: NonNullable<Json>;
          scene_path?: string | null;
          space_id?: string;
          template?: string | null;
          thumbnail_path?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'whiteboards_space_id_fkey';
            columns: ['space_id'];
            isOneToOne: false;
            referencedRelation: 'spaces';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      v_daily_productivity: {
        Row: {
          activity_type_id: string;
          day: string | null;
          seconds: number | null;
          sessions: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'activity_sessions_activity_type_id_user_id_fkey';
            columns: ['activity_type_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'activity_types';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      v_daily_quota: {
        Row: {
          day: string | null;
          granted_minutes: number | null;
          remaining_minutes: number | null;
          used_minutes: number | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      accept_space_invite: { Args: { p_token: string }; Returns: string };
      accept_space_invite_by_id: { Args: { p_invite: string }; Returns: string };
      admin_set_admin: { Args: { p_admin: boolean; p_user: string }; Returns: undefined };
      admin_set_disabled: { Args: { p_disabled: boolean; p_user: string }; Returns: undefined };
      admin_set_quota: {
        Args: { p_messages: number; p_photos: number; p_user: string };
        Returns: undefined;
      };
      admin_user: { Args: { p_user: string }; Returns: Json };
      admin_users: { Args: { p_filter: string; p_limit: number; p_search: string }; Returns: Json };
      assert_app_admin: { Args: Record<PropertyKey, never>; Returns: undefined };
      assert_confirmed_admin: { Args: Record<PropertyKey, never>; Returns: undefined };
      assistant_access: { Args: { p_user: string }; Returns: Json };
      assistant_admin_summary: { Args: Record<PropertyKey, never>; Returns: Json };
      assistant_month_cost: { Args: Record<PropertyKey, never>; Returns: number };
      assistant_reserve: {
        Args: { p_photo: boolean; p_reserved: number; p_user: string };
        Returns: Json;
      };
      assistant_set_limits: {
        Args: {
          p_budget_micros: number;
          p_messages: number;
          p_money: string;
          p_photos: number;
          p_plans: string;
        };
        Returns: undefined;
      };
      assistant_settle: {
        Args: {
          p_cost: number;
          p_day: string;
          p_photo: boolean;
          p_refund: boolean;
          p_reserved: number;
          p_user: string;
        };
        Returns: undefined;
      };
      assistant_status: { Args: Record<PropertyKey, never>; Returns: Json };
      assistant_today: { Args: { p_user: string }; Returns: string };
      can_see_avatar: { Args: { p_path: string }; Returns: boolean };
      can_use_card_file: { Args: { p_min_role: string; p_name: string }; Returns: boolean };
      can_use_notebook_file: { Args: { p_min_role: string; p_name: string }; Returns: boolean };
      can_use_space_receipt: { Args: { p_min_role: string; p_name: string }; Returns: boolean };
      can_write_space_money: {
        Args: { p_kind: string; p_space: string; p_user: string };
        Returns: boolean;
      };
      catalog_object_active: { Args: { object_name: string }; Returns: boolean };
      coach_weekly_tick: { Args: Record<PropertyKey, never>; Returns: number };
      create_space_invite: {
        Args: {
          p_days?: number;
          p_email?: string;
          p_max_uses?: number;
          p_role: string;
          p_space: string;
        };
        Returns: {
          expires_at: string;
          id: string;
          token: string;
        }[];
      };
      decline_space_invite: { Args: { p_invite: string }; Returns: undefined };
      hash_invite_token: { Args: { p_token: string }; Returns: string };
      is_app_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_confirmed_app_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_space_member: { Args: { p_min_role?: string; p_space: string }; Returns: boolean };
      is_space_topic_member: { Args: { p_topic: string }; Returns: boolean };
      is_team_space: { Args: { p_space: string }; Returns: boolean };
      leave_space: { Args: { p_space: string }; Returns: undefined };
      my_email: { Args: Record<PropertyKey, never>; Returns: string };
      my_space_invites: {
        Args: Record<PropertyKey, never>;
        Returns: {
          expires_at: string;
          invite_id: string;
          inviter_name: string;
          role: string;
          space_color: string;
          space_id: string;
          space_name: string;
        }[];
      };
      notebook_compare_versions: { Args: { a: Json; b: Json }; Returns: string };
      notebook_merge_boxes: { Args: { p_new: Json; p_old: Json }; Returns: Json };
      personal_space_id: { Args: { p_user: string }; Returns: string };
      preview_space_invite: {
        Args: { p_token: string };
        Returns: {
          expires_at: string;
          invite_id: string;
          inviter_name: string;
          role: string;
          space_color: string;
          space_id: string;
          space_name: string;
          status: string;
        }[];
      };
      save_whiteboard: {
        Args: { p_base_version: number; p_id: string; p_scene: Json; p_title: string };
        Returns: number;
      };
      save_whiteboard_file: {
        Args: {
          p_base_version: number;
          p_id: string;
          p_scene_path: string;
          p_thumbnail_path?: string;
          p_title: string;
        };
        Returns: number;
      };
      space_member_profile: {
        Args: { p_space: string; p_user: string };
        Returns: {
          avatar_path: string;
          bio: string;
          books_written: number;
          cover: string;
          display_name: string;
          focus_seconds: number;
          headline: string;
          tasks_done: number;
          user_id: string;
        }[];
      };
      space_member_profiles: {
        Args: { p_space: string };
        Returns: {
          avatar_path: string;
          display_name: string;
          user_id: string;
        }[];
      };
      space_role: { Args: { p_space: string }; Returns: string };
      space_role_rank: { Args: { p_role: string }; Returns: number };
      space_rpc_active: { Args: Record<PropertyKey, never>; Returns: boolean };
      storage_cleanup_tick: { Args: Record<PropertyKey, never>; Returns: number };
      storage_orphans: {
        Args: { p_grace?: string; p_limit?: number };
        Returns: {
          bucket_id: string;
          name: string;
        }[];
      };
      transfer_space_ownership: {
        Args: { p_new_owner: string; p_space: string };
        Returns: undefined;
      };
      was_space_member: { Args: { p_space: string }; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
