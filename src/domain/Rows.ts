import type { Enums, Tables } from '@/integrations/supabase/types';

export type Unit = Tables<'units'>;
export type Aisle = Tables<'aisles'>;
export type Origin = Tables<'origins'>;
export type Tag = Tables<'tags'>;
export type RecipeType = Enums<'recipe_type'>;
export type Difficulty = Enums<'difficulty_level'>;
export type PriceLevel = Enums<'price_level'>;
export type Diet = Enums<'diet_type'>;

export interface Product extends Tables<'shopping_products'> {
  aisles: Aisle;
  units: Unit | null;
  product_seasons: Pick<Tables<'product_seasons'>, 'month'>[];
  essential_products: Pick<Tables<'essential_products'>, 'id'> | null;
}

export interface ProductSummary {
  id: string;
  name: string;
  aisle_id: string;
}

export interface Ingredient extends Tables<'ingredients'> {
  units: Unit | null;
  shopping_products: ProductSummary & Pick<Tables<'shopping_products'>, 'is_always_home'>;
}

export interface Recipe extends Tables<'recipes'> {
  origins: Origin | null;
  ingredients: Ingredient[];
  steps: Tables<'steps'>[];
  recipe_tags: { tags: Tag }[];
}

export interface ShoppingItem extends Tables<'shopping_list_items'> {
  units: Unit | null;
  shopping_products: ProductSummary;
}

export interface MealRecipe {
  id: string;
  title: string;
  image_url: string | null;
}

export interface PlannedDish extends Tables<'planned_dishes'> {
  recipes: MealRecipe | null;
}

export interface WeeklyLunch extends Tables<'weekly_lunches'> {
  recipes: MealRecipe | null;
}
