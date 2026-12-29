export interface IngredientRow {
  readonly name: string;
  readonly quantity: number | null;
  readonly product_id: string | null;
  readonly units: { readonly name: string } | null;
  readonly shopping_products: { readonly name: string } | null;
}
