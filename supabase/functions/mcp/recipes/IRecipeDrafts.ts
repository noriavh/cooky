import type { RecipeDraft } from "./RecipeDraft.ts";
import type { RecipeInput } from "./RecipeInput.ts";

export interface IRecipeDrafts {
  Draft(input: RecipeInput): Promise<RecipeDraft>;
}
