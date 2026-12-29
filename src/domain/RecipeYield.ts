import { Quantity } from './Quantity';
import type { Recipe } from './Rows';

export class RecipeYield {
  constructor(private readonly recipe: Pick<Recipe, 'yield_quantity' | 'yield_unit' | 'servings'>) {}

  Amount(): number {
    return this.recipe.yield_quantity || this.recipe.servings || 4;
  }

  Unit(): string {
    return this.recipe.yield_unit ?? 'portions';
  }

  Label(amount: number): string {
    return `${new Quantity(amount).Practical().Label()} ${this.UnitFor(amount)}`;
  }

  UnitFor(amount: number): string {
    if (amount < 2 === this.Amount() < 2) return this.Unit();
    const [first, ...others]: string[] = this.Unit().split(' ');
    return [this.Agreed(first, amount), ...others].join(' ');
  }

  private Agreed(word: string, amount: number): string {
    const singular: string = word.replace(/s$/, '');
    if (word.length < 3) return word;
    return amount < 2 ? singular : /[xz]$/.test(word) ? word : `${singular}s`;
  }
}
