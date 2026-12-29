import type { IngredientLines } from "./IngredientLines.ts";
import type { RecipeLinks } from "./RecipeLinks.ts";
import type { StepInput } from "./StepInput.ts";

export class RecipeDraft {
  constructor(
    private readonly fields: Record<string, unknown>,
    private readonly ingredients: IngredientLines | undefined,
    private readonly steps: StepInput[] | undefined,
    private readonly links: RecipeLinks,
  ) {}

  Serialize(): Record<string, unknown> {
    return {
      p_fields: this.ingredients ? { ...this.fields, diet: this.ingredients.Diet() } : this.fields,
      p_ingredients: this.ingredients?.Serialize() ?? null,
      p_steps: this.steps ?? null,
      ...this.links.Serialize(),
    };
  }
}
