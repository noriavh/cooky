import type { PlannedRecipeRow } from "./PlannedRecipeRow.ts";

export interface MealRow {
  readonly date?: string;
  readonly choice?: string | null;
  readonly custom_text: string | null;
  readonly shopped_at: string | null;
  readonly recipes: PlannedRecipeRow | null;
}
