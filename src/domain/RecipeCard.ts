import { Duration } from './Duration';
import { Labels } from './Labels';
import type { Recipe } from './Rows';

export class RecipeCard {
  private readonly labels: Labels = new Labels();

  constructor(private readonly recipe: Recipe) {}

  ShortSummary(): string {
    const diet: string = { vegan: 'Végan', vegetarian: 'Végé', pescetarian: 'Poisson', none: '' }[this.recipe.diet ?? 'none'];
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
    if (this.recipe.prep_time) parts.push(`${new Duration(this.recipe.prep_time).Label()} de préparation`);
    if (this.recipe.cook_time) parts.push(`${new Duration(this.recipe.cook_time).Label()} de cuisson`);
    return parts.join(', ');
  }

  Time(): string {
    const total: Duration = new Duration((this.recipe.prep_time ?? 0) + (this.recipe.cook_time ?? 0));
    return total.IsKnown() ? total.Label() : '';
  }

  private Type(): string {
    return this.labels.RecipeTypes().find(([type]) => type === this.recipe.recipe_type)?.[1] ?? '';
  }

  private Diet(): string {
    if (!this.recipe.diet || this.recipe.diet === 'none') return '';
    return this.labels.Diets().find(([diet]) => diet === this.recipe.diet)?.[1] ?? '';
  }

  private Difficulty(): string {
    return this.labels.Difficulties().find(([level]) => level === this.recipe.difficulty)?.[1] ?? '';
  }

  private Joined(parts: string[]): string {
    return parts.filter((part) => part !== '').join(' · ');
  }
}
