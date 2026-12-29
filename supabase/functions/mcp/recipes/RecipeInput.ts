import type { BaseInput } from "./BaseInput.ts";
import type { IngredientInput } from "./IngredientInput.ts";
import type { StepInput } from "./StepInput.ts";

export interface RecipeInput {
  readonly origin?: string | null;
  readonly tags?: string[];
  readonly ingredients?: IngredientInput[];
  readonly steps?: StepInput[];
  readonly bases?: BaseInput[];
  readonly ready_product?: IngredientInput | null;
  readonly [field: string]: unknown;
}
