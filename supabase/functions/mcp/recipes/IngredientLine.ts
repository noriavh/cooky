import type { CatalogList } from "../catalog/CatalogList.ts";
import type { Product } from "../products/Product.ts";
import type { IDietIngredient } from "./IDietIngredient.ts";
import type { IngredientInput } from "./IngredientInput.ts";

export class IngredientLine implements IDietIngredient {
  constructor(
    private readonly input: IngredientInput,
    private readonly product: Product,
    private readonly units: CatalogList,
  ) {}

  Name(): string {
    return this.product.Name();
  }

  AisleName(): string {
    return this.product.Placement().Aisle().Name();
  }

  Serialize(): Record<string, unknown> {
    return {
      quantity: this.input.quantity ?? null,
      unit_id: this.input.unit ? this.units.IdOf(this.input.unit) : null,
      product_id: this.product.Id(),
    };
  }
}
