import { ComposedRecipe } from './ComposedRecipe';
import { Duration } from './Duration';
import { Labels } from './Labels';
import type { Diet, Recipe } from './Rows';

export class RecipeCard {
  private readonly labels: Labels = new Labels();

  constructor(private readonly recipe: Recipe) {}

  ShortSummary(): string {
    const diet: string = { vegan: 'Végan', vegetarian: 'Végé', pescetarian: 'Poisson', none: '' }[this.DietKey()];
    return this.Joined([this.Time(), this.Type(), diet]);
  }

  LongSummary(): string {
    return this.Joined([this.Time(), this.Type(), this.Diet(), this.recipe.difficulty === 'facile' ? '' : this.Difficulty()]);
  }

  Facts(): string {
    return this.Joined([
      this.Difficulty(),
      this.labels.Budgets().find(([level]) => level === this.recipe.price_level)?.[1] ?? '',
      this.Type(),
      this.Diet(),
      this.recipe.origins?.name ?? '',
      ...this.recipe.recipe_tags.map((link) => link.tags.name),
    ]);
  }

  Timing(): string {
    const parts: string[] = [];
    const composed: ComposedRecipe = new ComposedRecipe(this.recipe);
    if (composed.PrepMinutes()) parts.push(`${new Duration(composed.PrepMinutes()).Label()} de préparation`);
    if (composed.CookMinutes()) parts.push(`${new Duration(composed.CookMinutes()).Label()} de cuisson`);
    return parts.join(', ');
  }

  Time(): string {
    const composed: ComposedRecipe = new ComposedRecipe(this.recipe);
    const total: Duration = new Duration(composed.PrepMinutes() + composed.CookMinutes());
    return total.IsKnown() ? total.Label() : '';
  }

  private Type(): string {
    return this.labels.RecipeTypes().find(([type]) => type === this.recipe.recipe_type)?.[1] ?? '';
  }

  private Diet(): string {
    const known: Diet = this.DietKey();
    return known === 'none' ? '' : (this.labels.Diets().find(([diet]) => diet === known)?.[1] ?? '');
  }

  private DietKey(): Diet {
    return new ComposedRecipe(this.recipe).Diet();
  }

  private Difficulty(): string {
    return this.labels.Difficulties().find(([level]) => level === this.recipe.difficulty)?.[1] ?? '';
  }

  private Joined(parts: string[]): string {
    return parts.filter((part) => part !== '').join(' · ');
  }
}
