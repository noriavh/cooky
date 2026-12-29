export interface ShoppingItemChange {
  readonly quantity?: number | null;
  readonly unit?: string | null;
  readonly aisle?: string;
  readonly checked?: boolean;
}
