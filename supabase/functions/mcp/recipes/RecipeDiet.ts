import { DietScale } from "./DietScale.ts";
import type { IDietIngredient } from "./IDietIngredient.ts";

export class RecipeDiet {
  private readonly aisles = new Map([
    ["viande", "none"],
    ["charcuterie", "none"],
    ["poisson et fruits de mer", "pescetarian"],
    ["produits laitiers", "vegetarian"],
    ["crèmerie", "vegetarian"],
  ]);

  constructor(private readonly ingredients: IDietIngredient[]) {}

  Value(): string {
    return new DietScale().Strictest(this.ingredients.flatMap((ingredient) => [this.EggDiet(ingredient), this.AisleDiet(ingredient)]));
  }

  private EggDiet(ingredient: IDietIngredient): string {
    return ingredient.Name().toLowerCase().includes("oeuf") ? "vegetarian" : "vegan";
  }

  private AisleDiet(ingredient: IDietIngredient): string {
    const aisle = ingredient.AisleName().toLowerCase();
    for (const [restricted, diet] of this.aisles) {
      if (aisle.includes(restricted)) return diet;
    }
    return "vegan";
  }
}
