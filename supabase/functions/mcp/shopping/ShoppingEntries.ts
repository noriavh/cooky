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
    const [shelf, units] = await Promise.all([this.products.Shelf(), this.catalog.Units()]);
    const products = shelf.Linked(inputs);
    return inputs.map((input, index) => new ShoppingEntry(input, products[index], units).Serialize());
  }

  async Changes(change: ShoppingItemChange): Promise<Record<string, unknown>> {
    const { unit, ...fields } = change;
    return {
      ...fields,
      ...(unit === undefined ? {} : { unit_id: unit && (await this.catalog.Units()).IdOf(unit) }),
    };
  }
}
