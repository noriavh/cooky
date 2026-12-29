import { DietScale } from './DietScale';
import { RecipeYield } from './RecipeYield';
import type { Diet, Ingredient, Recipe, RecipeBase, Step } from './Rows';

export interface RecipePart {
  key: string;
  title: string;
  amount: string;
  baseId: string | null;
  factor: number;
  ingredients: Ingredient[];
  steps: Step[];
}

export class ComposedRecipe {
  constructor(private readonly recipe: Recipe) {}

  Parts(factor: number): RecipePart[] {
    const { id, title, ingredients, steps } = this.recipe;
    const own: RecipePart = { key: id, title, amount: '', baseId: null, factor, ingredients, steps };
    return [...this.recipe.recipe_bases.map((link) => this.BasePart(link, factor)), own];
  }

  Ingredients(): Ingredient[] {
    return [...this.recipe.recipe_bases.flatMap((link) => link.base.ingredients), ...this.recipe.ingredients];
  }

  Diet(): Diet {
    return new DietScale([]).Strictest([this.recipe.diet, ...this.recipe.recipe_bases.map((link) => link.base.diet)]);
  }

  PrepMinutes(): number {
    return this.recipe.recipe_bases.reduce((total, link) => total + (link.base.prep_time ?? 0), this.recipe.prep_time ?? 0);
  }

  CookMinutes(): number {
    return this.recipe.recipe_bases.reduce((total, link) => total + (link.base.cook_time ?? 0), this.recipe.cook_time ?? 0);
  }

  private BasePart({ base, quantity }: RecipeBase, factor: number): RecipePart {
    const given: RecipeYield = new RecipeYield(base);
    return {
      key: base.id,
      title: base.title,
      amount: given.Label(quantity * factor),
      baseId: base.id,
      factor: (quantity * factor) / given.Amount(),
      ingredients: base.ingredients,
      steps: base.steps,
    };
  }
}
