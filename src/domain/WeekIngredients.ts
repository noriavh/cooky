import { Quantity } from './Quantity';
import type { Aisle, Ingredient, Recipe } from './Rows';

export interface ServedRecipe {
  recipe: Pick<Recipe, 'servings' | 'ingredients'>;
  servings: number;
}

export interface NeededProduct {
  id: string;
  name: string;
  amount: string;
}

export interface NeededAisle {
  id: string;
  name: string;
  products: NeededProduct[];
}

interface Portion {
  ingredient: Ingredient;
  factor: number;
}

export class WeekIngredients {
  constructor(
    private readonly dishes: ServedRecipe[],
    private readonly aisles: Aisle[],
  ) {}

  Aisles(): NeededAisle[] {
    const portions: Map<string, Portion[]> = this.Portions();
    return this.aisles
      .map((aisle) => ({ id: aisle.id, name: aisle.name, products: this.Products(portions, aisle.id) }))
      .filter((aisle) => aisle.products.length > 0);
  }

  private Portions(): Map<string, Portion[]> {
    const portions: Map<string, Portion[]> = new Map();
    for (const { recipe, servings } of this.dishes) {
      const factor: number = servings / (recipe.servings || 4);
      for (const ingredient of recipe.ingredients) {
        portions.set(ingredient.product_id, [...(portions.get(ingredient.product_id) ?? []), { ingredient, factor }]);
      }
    }
    return portions;
  }

  private Products(portions: Map<string, Portion[]>, aisleId: string): NeededProduct[] {
    return [...portions.values()]
      .filter(([first]) => first.ingredient.shopping_products.aisle_id === aisleId)
      .map((group) => ({ id: group[0].ingredient.product_id, name: group[0].ingredient.shopping_products.name, amount: this.Amount(group) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  private Amount(portions: Portion[]): string {
    const sums: Map<string, number> = new Map();
    for (const { ingredient, factor } of portions) {
      if (ingredient.quantity === null) continue;
      const unit: string = ingredient.units?.abbreviation ?? ingredient.units?.name ?? '';
      sums.set(unit, (sums.get(unit) ?? 0) + ingredient.quantity * factor);
    }
    return [...sums].map(([unit, sum]) => new Quantity(sum, unit || null).Practical().Label()).join(' + ');
  }
}
