export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      aisles: {
        Row: {
          icon: string | null
          id: string
          is_food: boolean
          name: string
          position: number
        }
        Insert: {
          icon?: string | null
          id?: string
          is_food?: boolean
          name: string
          position?: number
        }
        Update: {
          icon?: string | null
          id?: string
          is_food?: boolean
          name?: string
          position?: number
        }
        Relationships: []
      }
      essential_products: {
        Row: {
          created_at: string
          id: string
          product_id: string
          quantity: number | null
          unit_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          quantity?: number | null
          unit_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number | null
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "essential_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "shopping_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essential_products_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      ingredients: {
        Row: {
          id: string
          position: number
          product_id: string
          quantity: number | null
          recipe_id: string
          unit_id: string | null
        }
        Insert: {
          id?: string
          position?: number
          product_id: string
          quantity?: number | null
          recipe_id: string
          unit_id?: string | null
        }
        Update: {
          id?: string
          position?: number
          product_id?: string
          quantity?: number | null
          recipe_id?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ingredients_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shopping_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ingredients_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_meal_items: {
        Row: {
          created_at: string
          id: string
          meal_id: string
          product_id: string
          source_recipe_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          meal_id: string
          product_id: string
          source_recipe_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          meal_id?: string
          product_id?: string
          source_recipe_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_meal_items_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "journal_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_meal_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shopping_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_meal_items_source_recipe_id_fkey"
            columns: ["source_recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_meals: {
        Row: {
          created_at: string
          date: string
          id: string
          note: string | null
          score: string | null
          slot_name: string | null
          slot_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          id?: string
          note?: string | null
          score?: string | null
          slot_name?: string | null
          slot_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          score?: string | null
          slot_name?: string | null
          slot_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      origins: {
        Row: {
          emoji: string | null
          id: string
          name: string
        }
        Insert: {
          emoji?: string | null
          id?: string
          name: string
        }
        Update: {
          emoji?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      planned_dishes: {
        Row: {
          choice: string | null
          custom_text: string | null
          date: string
          recipe_id: string | null
          shopped_at: string | null
        }
        Insert: {
          choice?: string | null
          custom_text?: string | null
          date: string
          recipe_id?: string | null
          shopped_at?: string | null
        }
        Update: {
          choice?: string | null
          custom_text?: string | null
          date?: string
          recipe_id?: string | null
          shopped_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "planned_dishes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      product_merges: {
        Row: {
          backup: Json | null
          created_at: string
          id: string
          impact: Json
          merged_at: string | null
          requested_by: string
          source_id: string
          target_id: string
        }
        Insert: {
          backup?: Json | null
          created_at?: string
          id?: string
          impact: Json
          merged_at?: string | null
          requested_by: string
          source_id: string
          target_id: string
        }
        Update: {
          backup?: Json | null
          created_at?: string
          id?: string
          impact?: Json
          merged_at?: string | null
          requested_by?: string
          source_id?: string
          target_id?: string
        }
        Relationships: []
      }
      product_seasons: {
        Row: {
          created_at: string
          id: string
          month: number
          product_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          month: number
          product_id: string
        }
        Update: {
          created_at?: string
          id?: string
          month?: number
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_seasons_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shopping_products"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          diet: Database["public"]["Enums"]["diet_type"] | null
          id: string
          updated_at: string
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          diet?: Database["public"]["Enums"]["diet_type"] | null
          id: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          diet?: Database["public"]["Enums"]["diet_type"] | null
          id?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      recipe_bases: {
        Row: {
          base_id: string
          position: number
          quantity: number
          recipe_id: string
        }
        Insert: {
          base_id: string
          position?: number
          quantity: number
          recipe_id: string
        }
        Update: {
          base_id?: string
          position?: number
          quantity?: number
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_bases_base_id_fkey"
            columns: ["base_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_bases_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_tags: {
        Row: {
          recipe_id: string
          tag_id: string
        }
        Insert: {
          recipe_id: string
          tag_id: string
        }
        Update: {
          recipe_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_tags_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          cook_time: number | null
          created_at: string
          created_by: string | null
          description: string | null
          diet: Database["public"]["Enums"]["diet_type"] | null
          difficulty: Database["public"]["Enums"]["difficulty_level"] | null
          id: string
          image_url: string | null
          origin_id: string | null
          prep_time: number | null
          price_level: Database["public"]["Enums"]["price_level"] | null
          ready_product_id: string | null
          ready_quantity: number | null
          ready_unit_id: string | null
          recipe_type: Database["public"]["Enums"]["recipe_type"]
          servings: number | null
          source_url: string | null
          title: string
          updated_at: string
          yield_quantity: number | null
          yield_unit: string | null
        }
        Insert: {
          cook_time?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          diet?: Database["public"]["Enums"]["diet_type"] | null
          difficulty?: Database["public"]["Enums"]["difficulty_level"] | null
          id?: string
          image_url?: string | null
          origin_id?: string | null
          prep_time?: number | null
          price_level?: Database["public"]["Enums"]["price_level"] | null
          ready_product_id?: string | null
          ready_quantity?: number | null
          ready_unit_id?: string | null
          recipe_type?: Database["public"]["Enums"]["recipe_type"]
          servings?: number | null
          source_url?: string | null
          title: string
          updated_at?: string
          yield_quantity?: number | null
          yield_unit?: string | null
        }
        Update: {
          cook_time?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          diet?: Database["public"]["Enums"]["diet_type"] | null
          difficulty?: Database["public"]["Enums"]["difficulty_level"] | null
          id?: string
          image_url?: string | null
          origin_id?: string | null
          prep_time?: number | null
          price_level?: Database["public"]["Enums"]["price_level"] | null
          ready_product_id?: string | null
          ready_quantity?: number | null
          ready_unit_id?: string | null
          recipe_type?: Database["public"]["Enums"]["recipe_type"]
          servings?: number | null
          source_url?: string | null
          title?: string
          updated_at?: string
          yield_quantity?: number | null
          yield_unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recipes_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipes_ready_product_id_fkey"
            columns: ["ready_product_id"]
            isOneToOne: false
            referencedRelation: "shopping_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipes_ready_unit_id_fkey"
            columns: ["ready_unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_list_items: {
        Row: {
          checked: boolean
          created_at: string
          id: string
          product_id: string
          quantity: number | null
          unit_id: string | null
          updated_at: string
        }
        Insert: {
          checked?: boolean
          created_at?: string
          id?: string
          product_id: string
          quantity?: number | null
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          checked?: boolean
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number | null
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_list_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shopping_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopping_list_items_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_products: {
        Row: {
          aisle_id: string
          created_at: string
          id: string
          is_always_home: boolean
          name: string
          unit_id: string | null
          updated_at: string
        }
        Insert: {
          aisle_id: string
          created_at?: string
          id?: string
          is_always_home?: boolean
          name: string
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          aisle_id?: string
          created_at?: string
          id?: string
          is_always_home?: boolean
          name?: string
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_products_aisle_id_fkey"
            columns: ["aisle_id"]
            isOneToOne: false
            referencedRelation: "aisles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopping_products_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      steps: {
        Row: {
          content: string
          id: string
          is_title: boolean
          position: number
          recipe_id: string
        }
        Insert: {
          content: string
          id?: string
          is_title?: boolean
          position: number
          recipe_id: string
        }
        Update: {
          content?: string
          id?: string
          is_title?: boolean
          position?: number
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "steps_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      units: {
        Row: {
          abbreviation: string | null
          id: string
          is_measured: boolean
          name: string
        }
        Insert: {
          abbreviation?: string | null
          id?: string
          is_measured?: boolean
          name: string
        }
        Update: {
          abbreviation?: string | null
          id?: string
          is_measured?: boolean
          name?: string
        }
        Relationships: []
      }
      weekly_lunches: {
        Row: {
          custom_text: string | null
          recipe_id: string | null
          shopped_at: string | null
          week_start: string
        }
        Insert: {
          custom_text?: string | null
          recipe_id?: string | null
          shopped_at?: string | null
          week_start: string
        }
        Update: {
          custom_text?: string | null
          recipe_id?: string | null
          shopped_at?: string | null
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_lunches_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_shopping_items: { Args: { p_items: Json }; Returns: number }
      is_connected_app: { Args: never; Returns: boolean }
      is_member: { Args: never; Returns: boolean }
      merge_products: {
        Args: { p_deleted_name: string; p_merge_id: string }
        Returns: Json
      }
      preview_product_merge: {
        Args: { p_source_id: string; p_target_id: string }
        Returns: Json
      }
      product_merge_impact: {
        Args: { p_source_id: string; p_target_id: string }
        Returns: Json
      }
      product_merge_side: {
        Args: {
          p_product: Database["public"]["Tables"]["shopping_products"]["Row"]
        }
        Returns: Json
      }
      recipes_with_product: {
        Args: { p_product_id: string }
        Returns: string[]
      }
      save_aisle_order: { Args: { p_aisle_ids: string[] }; Returns: undefined }
      save_recipe: {
        Args: {
          p_bases?: Json
          p_fields: Json
          p_ingredients?: Json
          p_recipe_id: string
          p_steps?: Json
          p_tag_ids?: string[]
        }
        Returns: string
      }
      shop_week: {
        Args: {
          p_bought?: string[]
          p_days: Json
          p_excluded?: string[]
          p_lunch?: Json
        }
        Returns: number
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      diet_type: "none" | "pescetarian" | "vegetarian" | "vegan"
      difficulty_level: "facile" | "moyen" | "difficile"
      price_level: "1" | "2" | "3"
      recipe_type:
        | "apero"
        | "entree"
        | "soupe"
        | "plat"
        | "dessert"
        | "boisson"
        | "petit_dejeuner"
        | "gouter"
        | "base"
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
    Enums: {
      diet_type: ["none", "pescetarian", "vegetarian", "vegan"],
      difficulty_level: ["facile", "moyen", "difficile"],
      price_level: ["1", "2", "3"],
      recipe_type: [
        "apero",
        "entree",
        "soupe",
        "plat",
        "dessert",
        "boisson",
        "petit_dejeuner",
        "gouter",
        "base",
      ],
    },
  },
} as const

