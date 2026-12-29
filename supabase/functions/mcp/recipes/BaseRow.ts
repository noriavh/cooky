import type { IngredientRow } from "./IngredientRow.ts";

export interface BaseRow {
  readonly id: string;
  readonly title: string;
  readonly diet: string | null;
  readonly prep_time: number | null;
  readonly cook_time: number | null;
  readonly servings: number | null;
  readonly yield_quantity: number | null;
  readonly yield_unit: string | null;
  readonly ready_quantity?: number | null;
  readonly ready_product?: { readonly id: string; readonly name: string } | null;
  readonly ready_unit?: { readonly name: string } | null;
  readonly ingredients: IngredientRow[];
  readonly steps?: { readonly content: string; readonly is_title: boolean }[];
}
