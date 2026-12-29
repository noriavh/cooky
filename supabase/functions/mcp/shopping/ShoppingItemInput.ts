export interface ShoppingItemInput {
  readonly name: string;
  readonly quantity?: number | null;
  readonly unit?: string | null;
  readonly aisle?: string | null;
  readonly product_id?: string | null;
}
