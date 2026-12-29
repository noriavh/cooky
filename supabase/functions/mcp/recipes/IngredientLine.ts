import type { CatalogList } from "../catalog/CatalogList.ts";
import type { Product } from "../products/Product.ts";
import type { ProductShelf } from "../products/ProductShelf.ts";
import type { IngredientInput } from "./IngredientInput.ts";

export class IngredientLine {
  constructor(
    private readonly input: IngredientInput,
    private readonly shelf: ProductShelf,
    private readonly units: CatalogList,
  ) {}

  Name(): string {
    return this.Product()?.Name() ?? this.input.name;
  }

  AisleName(): string {
    return this.Product()?.Placement().AisleName() ?? "";
  }

  IsLinked(): boolean {
    return this.Product() !== undefined;
  }

  Serialize(): Record<string, unknown> {
    return {
      name: this.Name(),
      quantity: this.input.quantity ?? null,
      unit_id: this.input.unit ? this.units.IdOf(this.input.unit) : null,
      product_id: this.Product()?.Id() ?? null,
    };
  }

  private Product(): Product | undefined {
    return this.shelf.Linked(this.input.name, this.input.product_id ?? undefined);
  }
}
