import type { IDietIngredient } from "./IDietIngredient.ts";

export class RecipeDiet {
  private readonly hierarchy = ["vegan", "vegetarian", "pescetarian", "none"];
  private readonly aisles = new Map([
    ["viande", "none"],
    ["charcuterie", "none"],
    ["poisson et fruits de mer", "pescetarian"],
    ["produits laitiers", "vegetarian"],
    ["crèmerie", "vegetarian"],
  ]);

  constructor(private readonly ingredients: IDietIngredient[]) {}

  Value(): string {
    const ranks = this.ingredients.map((ingredient) => Math.max(this.EggRank(ingredient), this.AisleRank(ingredient)));
    return this.hierarchy[Math.max(0, ...ranks)];
  }

  private EggRank(ingredient: IDietIngredient): number {
    return ingredient.Name().toLowerCase().includes("oeuf") ? this.hierarchy.indexOf("vegetarian") : 0;
  }

  private AisleRank(ingredient: IDietIngredient): number {
    const aisle = ingredient.AisleName().toLowerCase();
    for (const [restricted, diet] of this.aisles) {
      if (aisle.includes(restricted)) return this.hierarchy.indexOf(diet);
    }
    return 0;
  }
}
