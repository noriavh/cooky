export interface IngredientInput {
  readonly name: string;
  readonly quantity?: number | null;
  readonly unit?: string | null;
  readonly product_id?: string | null;
}
