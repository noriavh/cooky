import { ReadyMade } from './ReadyMade';
import { RecipeYield } from './RecipeYield';
import type { BaseRecipe, Ingredient, Recipe, ReadyProduct, Unit } from './Rows';

export interface ServedRecipe {
  recipe: Pick<Recipe, 'ingredients' | 'recipe_bases'>;
  factor: number;
}

export interface NeededLine {
  product: ReadyProduct;
  quantity: number | null;
  unit: Unit | null;
}

export interface NeededBase {
  id: string;
  name: string;
  amount: string;
  product: string;
  isBought: boolean;
}

interface BaseTotal {
  base: BaseRecipe;
  quantity: number;
}

export class NeededBases {
  constructor(
    private readonly dishes: ServedRecipe[],
    private readonly bought: string[] = [],
  ) {}

  Choices(): NeededBase[] {
    return this.Totals()
      .filter(({ base }) => base.ready_product !== null)
      .map(({ base, quantity }) => ({
        id: base.id,
        name: base.title,
        amount: new RecipeYield(base).Label(quantity),
        product: base.ready_product.name,
        isBought: this.IsBought(base),
      }));
  }

  Lines(): NeededLine[] {
    return [
      ...this.Totals().flatMap(({ base, quantity }) => this.BaseLines(base, quantity / new RecipeYield(base).Amount())),
      ...this.dishes.flatMap(({ recipe, factor }) => this.IngredientLines(recipe.ingredients, factor)),
    ];
  }

  private Totals(): BaseTotal[] {
    const totals: Map<string, BaseTotal> = new Map();
    for (const { recipe, factor } of this.dishes) {
      for (const { base, quantity } of recipe.recipe_bases) {
        totals.set(base.id, { base, quantity: (totals.get(base.id)?.quantity ?? 0) + quantity * factor });
      }
    }
    return [...totals.values()];
  }

  private BaseLines(base: BaseRecipe, factor: number): NeededLine[] {
    if (!this.IsBought(base)) return this.IngredientLines(base.ingredients, factor);
    return [{ product: base.ready_product, quantity: new ReadyMade(base).Quantity(factor), unit: base.ready_unit }];
  }

  private IngredientLines(ingredients: Ingredient[], factor: number): NeededLine[] {
    return ingredients.map(({ shopping_products, quantity, units }) => ({
      product: shopping_products,
      quantity: quantity === null ? null : quantity * factor,
      unit: units,
    }));
  }

  private IsBought(base: BaseRecipe): boolean {
    return base.ready_product !== null && this.bought.includes(base.id);
  }
}
