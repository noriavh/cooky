import { NormalizedText } from "../shared/NormalizedText.ts";
import { SingularWords } from "../shared/SingularWords.ts";
import type { IngredientRow } from "./IngredientRow.ts";
import { RecipeAddress } from "./RecipeAddress.ts";
import type { RecipeRow } from "./RecipeRow.ts";

export class Recipe {
  constructor(
    private readonly row: RecipeRow,
    private readonly editable: boolean,
    private readonly origin: string,
  ) {}

  Id(): string {
    return this.row.id;
  }

  IsEditable(): boolean {
    return this.editable;
  }

  Matches(query: string, type: string | undefined): boolean {
    if (type && this.row.recipe_type !== type) return false;
    return [this.row.title, ...this.IngredientNames()].some((text) =>
      new NormalizedText(text).Includes(query) || new SingularWords(text).Includes(query)
    );
  }

  Summary(): Record<string, unknown> {
    return {
      id: this.row.id,
      title: this.row.title,
      recipe_type: this.row.recipe_type,
      diet: this.row.diet,
      prep_time: this.row.prep_time,
      cook_time: this.row.cook_time,
      has_photo: Boolean(this.row.image_url),
      editable: this.editable,
      url: new RecipeAddress(this.origin, this.row.id).Page(),
    };
  }

  Details(): Record<string, unknown> {
    return {
      ...this.Summary(),
      description: this.row.description,
      difficulty: this.row.difficulty,
      price_level: this.row.price_level,
      servings: this.row.servings,
      origin: this.row.origins?.name ?? null,
      source_url: this.row.source_url,
      image_url: this.row.image_url,
      tags: (this.row.recipe_tags ?? []).map((link) => link.tags?.name).filter(Boolean),
      ingredients: this.row.ingredients.map((ingredient) => this.Ingredient(ingredient)),
      steps: (this.row.steps ?? []).map((step) => step.content),
    };
  }

  private Ingredient(row: IngredientRow): Record<string, unknown> {
    return {
      name: row.shopping_products?.name ?? row.name,
      quantity: row.quantity,
      unit: row.units?.name ?? null,
      product_id: row.product_id,
    };
  }

  private IngredientNames(): string[] {
    return this.row.ingredients.map((ingredient) => ingredient.shopping_products?.name ?? ingredient.name);
  }
}
