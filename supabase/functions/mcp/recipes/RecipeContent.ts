import type { BaseRow } from "./BaseRow.ts";
import type { IngredientRow } from "./IngredientRow.ts";

export class RecipeContent {
  constructor(private readonly row: BaseRow) {}

  Names(): string[] {
    return [this.row.title, ...this.row.ingredients.map((ingredient) => ingredient.shopping_products.name)];
  }

  Serialize(): Record<string, unknown> {
    return {
      yield_quantity: this.row.yield_quantity,
      yield_unit: this.row.yield_unit,
      ready_product: this.ReadyProduct(),
      ingredients: this.row.ingredients.map((ingredient) => this.Ingredient(ingredient)),
      steps: (this.row.steps ?? []).map((step) => step.is_title ? { title: step.content } : step.content),
    };
  }

  private ReadyProduct(): Record<string, unknown> | null {
    if (!this.row.ready_product) return null;
    return {
      name: this.row.ready_product.name,
      quantity: this.row.ready_quantity,
      unit: this.row.ready_unit?.name ?? null,
      product_id: this.row.ready_product.id,
    };
  }

  private Ingredient(row: IngredientRow): Record<string, unknown> {
    return {
      name: row.shopping_products.name,
      quantity: row.quantity,
      unit: row.units?.name ?? null,
      product_id: row.product_id,
    };
  }
}
