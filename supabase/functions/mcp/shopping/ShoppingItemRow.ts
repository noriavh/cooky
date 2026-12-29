export interface ShoppingItemRow {
  readonly id: string;
  readonly name: string;
  readonly quantity: number | null;
  readonly checked: boolean;
  readonly product_id: string | null;
  readonly units: { readonly name: string } | null;
  readonly aisles: { readonly name: string } | null;
}
