export interface IngredientRow {
  readonly quantity: number | null;
  readonly product_id: string;
  readonly units: { readonly name: string } | null;
  readonly shopping_products: { readonly name: string };
}
