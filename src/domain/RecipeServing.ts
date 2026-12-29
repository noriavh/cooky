import { Quantity } from './Quantity';
import { RecipeYield } from './RecipeYield';
import type { Recipe } from './Rows';

export class RecipeServing {
  constructor(
    private readonly recipe: Recipe,
    private readonly chosen: number | null = null,
  ) {}

  Factor(): number {
    return this.Amount() / this.Usual();
  }

  More(): RecipeServing {
    const next: number = this.IsBase() ? new Quantity(this.Amount()).Increased() : this.Amount() + 1;
    return new RecipeServing(this.recipe, next);
  }

  Less(): RecipeServing {
    const next: number = this.IsBase() ? new Quantity(this.Amount()).Decreased() : Math.max(1, this.Amount() - 1);
    return new RecipeServing(this.recipe, next);
  }

  Label(): string {
    if (this.IsBase()) return `Donne ${this.ShortLabel()}`;
    return `Pour ${this.Amount()} personne${this.Amount() > 1 ? 's' : ''}`;
  }

  ShortLabel(): string {
    return this.IsBase() ? new RecipeYield(this.recipe).Label(this.Amount()) : `${this.Amount()} pers.`;
  }

  private Amount(): number {
    return this.chosen ?? this.Usual();
  }

  private Usual(): number {
    return this.IsBase() ? new RecipeYield(this.recipe).Amount() : this.recipe.servings || 4;
  }

  private IsBase(): boolean {
    return this.recipe.recipe_type === 'base';
  }
}
