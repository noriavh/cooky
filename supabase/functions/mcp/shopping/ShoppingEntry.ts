import type { CatalogList } from "../catalog/CatalogList.ts";
import type { Product } from "../products/Product.ts";
import type { ShoppingItemInput } from "./ShoppingItemInput.ts";

export class ShoppingEntry {
  constructor(
    private readonly input: ShoppingItemInput,
    private readonly product: Product,
    private readonly units: CatalogList,
  ) {}

  Serialize(): Record<string, unknown> {
    return { product_id: this.product.Id(), quantity: this.input.quantity ?? 1, unit_id: this.UnitId() };
  }

  private UnitId(): string | null {
    if (this.input.unit) return this.units.IdOf(this.input.unit);
    return this.input.quantity ? this.product.Placement().UnitId() : null;
  }
}
