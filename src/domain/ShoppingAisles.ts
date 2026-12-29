import type { Aisle, ShoppingItem } from './Rows';

export interface AisleGroup {
  id: string;
  name: string;
  items: ShoppingItem[];
}

export class ShoppingAisles {
  constructor(
    private readonly items: ShoppingItem[],
    private readonly aisles: Aisle[],
  ) {}

  ToBuy(): AisleGroup[] {
    const left: ShoppingItem[] = this.items.filter((item) => !item.checked);
    return this.aisles
      .map((aisle) => ({ id: aisle.id, name: aisle.name, items: left.filter((item) => item.shopping_products.aisle_id === aisle.id) }))
      .filter((group) => group.items.length > 0);
  }

  Bought(): ShoppingItem[] {
    return this.items.filter((item) => item.checked);
  }
}
