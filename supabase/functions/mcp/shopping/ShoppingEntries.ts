import type { ICatalog } from "../catalog/ICatalog.ts";
import type { IProducts } from "../products/IProducts.ts";
import type { IShoppingEntries } from "./IShoppingEntries.ts";
import { ShoppingEntry } from "./ShoppingEntry.ts";
import type { ShoppingItemChange } from "./ShoppingItemChange.ts";
import type { ShoppingItemInput } from "./ShoppingItemInput.ts";

export class ShoppingEntries implements IShoppingEntries {
  constructor(
    private readonly catalog: ICatalog,
    private readonly products: IProducts,
  ) {}

  async Entries(inputs: ShoppingItemInput[]): Promise<Record<string, unknown>[]> {
    const [shelf, units, aisles] = await Promise.all([this.products.Shelf(), this.catalog.Units(), this.catalog.Aisles()]);
    return inputs.map((input) => new ShoppingEntry(input, shelf, units, aisles).Serialize());
  }

  async Changes(change: ShoppingItemChange): Promise<Record<string, unknown>> {
    const { unit, aisle, ...fields } = change;
    return {
      ...fields,
      ...(unit === undefined ? {} : { unit_id: unit && (await this.catalog.Units()).IdOf(unit) }),
      ...(aisle === undefined ? {} : { aisle_id: (await this.catalog.Aisles()).IdOf(aisle) }),
    };
  }
}
