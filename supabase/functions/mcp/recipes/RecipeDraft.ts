import type { IngredientLines } from "./IngredientLines.ts";

export class RecipeDraft {
  constructor(
    private readonly fields: Record<string, unknown>,
    private readonly ingredients: IngredientLines | undefined,
    private readonly steps: string[] | undefined,
    private readonly tagIds: string[] | undefined,
  ) {}

  UnlinkedIngredients(): string[] {
    return this.ingredients?.UnlinkedNames() ?? [];
  }

  Serialize(): Record<string, unknown> {
    return {
      p_fields: this.ingredients ? { ...this.fields, diet: this.ingredients.Diet() } : this.fields,
      p_ingredients: this.ingredients?.Serialize() ?? null,
      p_steps: this.steps ?? null,
      p_tag_ids: this.tagIds ?? null,
    };
  }
}
