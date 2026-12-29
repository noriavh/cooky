import { NormalizedText } from "../shared/NormalizedText.ts";
import { SingularWords } from "../shared/SingularWords.ts";
import { RecipeAddress } from "./RecipeAddress.ts";
import { RecipeBases } from "./RecipeBases.ts";
import { RecipeContent } from "./RecipeContent.ts";
import type { RecipeRow } from "./RecipeRow.ts";

export class Recipe {
  constructor(
    private readonly row: RecipeRow,
    private readonly origin: string,
  ) {}

  Id(): string {
    return this.row.id;
  }

  Matches(query: string, type: string | undefined): boolean {
    if (type && this.row.recipe_type !== type) return false;
    return [...this.Content().Names(), ...this.Bases().Names()].some((text) =>
      new NormalizedText(text).Includes(query) || new SingularWords(text).Includes(query)
    );
  }

  Summary(): Record<string, unknown> {
    return {
      id: this.row.id,
      title: this.row.title,
      recipe_type: this.row.recipe_type,
      diet: this.Bases().Diet(this.row.diet),
      prep_time: this.row.prep_time,
      cook_time: this.row.cook_time,
      ...this.Bases().Times(this.row.prep_time, this.row.cook_time),
      has_photo: Boolean(this.row.image_url),
      url: new RecipeAddress(this.origin, this.row.id).Page(),
    };
  }

  Details(): Record<string, unknown> {
    return {
      ...this.Summary(),
      description: this.row.description,
      difficulty: this.row.difficulty,
      price_level: this.row.price_level,
      servings: this.row.servings,
      origin: this.row.origins?.name ?? null,
      source_url: this.row.source_url,
      image_url: this.row.image_url,
      tags: (this.row.recipe_tags ?? []).map((link) => link.tags?.name).filter(Boolean),
      bases: this.Bases().Serialize(),
      ...this.Content().Serialize(),
      used_in: (this.row.used_in ?? []).map((link) => ({ recipe_id: link.recipe.id, title: link.recipe.title })),
    };
  }

  private Bases(): RecipeBases {
    return new RecipeBases(this.row.recipe_bases);
  }

  private Content(): RecipeContent {
    return new RecipeContent(this.row);
  }
}
