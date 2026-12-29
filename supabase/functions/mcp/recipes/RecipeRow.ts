import type { IngredientRow } from "./IngredientRow.ts";

export interface RecipeRow {
  readonly id: string;
  readonly owner_id: string;
  readonly family_id: string | null;
  readonly title: string;
  readonly description: string | null;
  readonly recipe_type: string;
  readonly diet: string | null;
  readonly difficulty: string | null;
  readonly price_level: string | null;
  readonly prep_time: number | null;
  readonly cook_time: number | null;
  readonly servings: number | null;
  readonly source_url: string | null;
  readonly image_url: string | null;
  readonly origins?: { readonly name: string } | null;
  readonly ingredients: IngredientRow[];
  readonly steps?: { readonly content: string }[];
  readonly recipe_tags?: { readonly tags: { readonly name: string } | null }[];
}
