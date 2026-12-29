import type { ShoppingItemRow } from "./ShoppingItemRow.ts";

export class ShoppingItem {
  constructor(private readonly row: ShoppingItemRow) {}

  IsPending(): boolean {
    return !this.row.checked;
  }

  IsAmong(productIds: unknown[]): boolean {
    return productIds.includes(this.row.product_id);
  }

  Serialize(): Record<string, unknown> {
    return {
      id: this.row.id,
      name: this.row.shopping_products.name,
      quantity: this.row.quantity,
      unit: this.row.units?.name ?? null,
      aisle: this.row.shopping_products.aisles.name,
      checked: this.row.checked,
      product_id: this.row.product_id,
    };
  }
}
