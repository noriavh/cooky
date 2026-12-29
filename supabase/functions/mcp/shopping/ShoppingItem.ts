import type { ShoppingItemRow } from "./ShoppingItemRow.ts";

export class ShoppingItem {
  constructor(private readonly row: ShoppingItemRow) {}

  IsPending(): boolean {
    return !this.row.checked;
  }

  IsLinked(): boolean {
    return this.row.product_id !== null;
  }

  Name(): string {
    return this.row.name;
  }

  Serialize(): Record<string, unknown> {
    return {
      id: this.row.id,
      name: this.row.name,
      quantity: this.row.quantity,
      unit: this.row.units?.name ?? null,
      aisle: this.row.aisles?.name ?? null,
      checked: this.row.checked,
      product_id: this.row.product_id,
    };
  }
}
