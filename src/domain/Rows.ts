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

export type Step = Tables<'steps'>;

export interface ReadyProduct extends ProductSummary {
  is_always_home: boolean;
}

export interface Ingredient extends Tables<'ingredients'> {
  units: Unit | null;
  shopping_products: ReadyProduct;
}

export interface BaseRecipe extends Tables<'recipes'> {
  ingredients: Ingredient[];
  steps: Step[];
  ready_product: ReadyProduct | null;
  ready_unit: Unit | null;
}

export interface RecipeBase extends Pick<Tables<'recipe_bases'>, 'quantity' | 'position'> {
  base: BaseRecipe;
}

export interface Recipe extends BaseRecipe {
  origins: Origin | null;
  recipe_tags: { tags: Tag }[];
  recipe_bases: RecipeBase[];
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
