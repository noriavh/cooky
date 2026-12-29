import { ComposedRecipe } from './ComposedRecipe';
import { DietScale } from './DietScale';
import type { Diet, Recipe } from './Rows';
import { SearchText } from './SearchText';
import { Seasons } from './Seasons';

export interface FilterChoices {
  text: string;
  type: string;
  season: boolean;
  diet: string;
  difficulty: string;
  origin: string;
  tag: string;
}

export class RecipeFilter {
  constructor(
    private readonly choices: FilterChoices,
    private readonly seasons: Seasons,
  ) {}

  Kept(recipes: Recipe[]): Recipe[] {
    return recipes.filter((recipe) => this.MatchesText(recipe) && this.MatchesKind(recipe) && this.MatchesOrigin(recipe));
  }

  Count(): number {
    const { diet, difficulty, origin, tag } = this.choices;
    return [diet, difficulty, origin, tag].filter((choice) => choice !== '').length;
  }

  private MatchesText(recipe: Recipe): boolean {
    const searched: SearchText = new SearchText(this.choices.text);
    if (searched.IsEmpty() || searched.IsWithin(recipe.title)) return true;
    if (recipe.recipe_bases.some((link) => searched.IsWithin(link.base.title))) return true;
    return new ComposedRecipe(recipe).Ingredients().some((ingredient) => searched.IsWithin(ingredient.shopping_products.name));
  }

  private MatchesKind(recipe: Recipe): boolean {
    const { type, difficulty, season, diet } = this.choices;
    if (type && recipe.recipe_type !== type) return false;
    if (difficulty && recipe.difficulty !== difficulty) return false;
    if (season && !this.seasons.AreInSeason(new ComposedRecipe(recipe).Ingredients())) return false;
    return !diet || new DietScale([]).Accepts(diet as Diet, new ComposedRecipe(recipe).Diet());
  }

  private MatchesOrigin(recipe: Recipe): boolean {
    const { origin, tag } = this.choices;
    if (origin && recipe.origin_id !== origin) return false;
    return !tag || recipe.recipe_tags.some((link) => link.tags.id === tag);
  }
}
