import type { CatalogList } from "../catalog/CatalogList.ts";
import type { ProductShelf } from "../products/ProductShelf.ts";
import type { ShoppingItemInput } from "./ShoppingItemInput.ts";

export class ShoppingEntry {
  constructor(
    private readonly input: ShoppingItemInput,
    private readonly shelf: ProductShelf,
    private readonly units: CatalogList,
    private readonly aisles: CatalogList,
  ) {}

  Serialize(): Record<string, unknown> {
    const product = this.shelf.Linked(this.input.name, this.input.product_id ?? undefined);
    return {
      name: product?.Name() ?? this.input.name,
      product_id: product?.Id() ?? null,
      quantity: this.input.quantity ?? null,
      unit_id: this.input.unit ? this.units.IdOf(this.input.unit) : product?.Placement().UnitId() ?? null,
      aisle_id: this.input.aisle
        ? this.aisles.IdOf(this.input.aisle)
        : product?.Placement().AisleId() ?? this.aisles.IdOf("Autres"),
    };
  }
}
