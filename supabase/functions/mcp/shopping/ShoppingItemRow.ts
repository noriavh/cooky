export interface ShoppingItemRow {
  readonly id: string;
  readonly quantity: number | null;
  readonly checked: boolean;
  readonly product_id: string;
  readonly units: { readonly name: string } | null;
  readonly shopping_products: { readonly name: string; readonly aisles: { readonly name: string } };
}
