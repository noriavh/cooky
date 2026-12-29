import type { IngredientInput } from "./IngredientInput.ts";

export interface RecipeInput {
  readonly origin?: string | null;
  readonly tags?: string[];
  readonly ingredients?: IngredientInput[];
  readonly steps?: string[];
  readonly [field: string]: unknown;
}
