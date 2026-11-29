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
      city_settings: {
        Row: {
          id: string
          taxi_x: number
          taxi_y: number
          updated_at: string
        }
        Insert: {
          id?: string
          taxi_x?: number
          taxi_y?: number
          updated_at?: string
        }
        Update: {
          id?: string
          taxi_x?: number
          taxi_y?: number
          updated_at?: string
        }
        Relationships: []
      }
      game_rooms: {
        Row: {
          created_at: string
          game_state: Json | null
          id: string
          player1_character: string | null
          player1_name: string
          player2_character: string | null
          player2_name: string | null
          room_code: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          game_state?: Json | null
          id?: string
          player1_character?: string | null
          player1_name: string
          player2_character?: string | null
          player2_name?: string | null
          room_code: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          game_state?: Json | null
          id?: string
          player1_character?: string | null
          player1_name?: string
          player2_character?: string | null
          player2_name?: string | null
          room_code?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      level_progress: {
        Row: {
          completed_at: string
          id: string
          level_id: string
          profile_id: string
        }
        Insert: {
          completed_at?: string
          id?: string
          level_id: string
          profile_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          level_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "level_progress_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "levels"
            referencedColumns: ["id"]
          },
        ]
      }
      levels: {
        Row: {
          author: string
          created_at: string
          height: number
          id: string
          map_data: Json
          name: string
          order_index: number
          time_of_day: string
          updated_at: string
          width: number
          world_slot: number | null
          world_x: number | null
          world_y: number | null
        }
        Insert: {
          author?: string
          created_at?: string
          height: number
          id?: string
          map_data: Json
          name: string
          order_index?: number
          time_of_day?: string
          updated_at?: string
          width: number
          world_slot?: number | null
          world_x?: number | null
          world_y?: number | null
        }
        Update: {
          author?: string
          created_at?: string
          height?: number
          id?: string
          map_data?: Json
          name?: string
          order_index?: number
          time_of_day?: string
          updated_at?: string
          width?: number
          world_slot?: number | null
          world_x?: number | null
          world_y?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          characters_unlocked: Json
          coin_bank: number
          completed_levels: Json
          created_at: string
          id: string
          is_admin: boolean
          name: string
          seen_characters: Json
          spins: number
          taxi_pass_used: boolean
          updated_at: string
        }
        Insert: {
          characters_unlocked?: Json
          coin_bank?: number
          completed_levels?: Json
          created_at?: string
          id: string
          is_admin?: boolean
          name?: string
          seen_characters?: Json
          spins?: number
          taxi_pass_used?: boolean
          updated_at?: string
        }
        Update: {
          characters_unlocked?: Json
          coin_bank?: number
          completed_levels?: Json
          created_at?: string
          id?: string
          is_admin?: boolean
          name?: string
          seen_characters?: Json
          spins?: number
          taxi_pass_used?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      claim_city_reward: {
        Args: { _character?: string; _level_id: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      pay_city_taxi: { Args: { _fare: number }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
