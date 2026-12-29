import type { BaseLinkRow } from "./BaseLinkRow.ts";
import { DietScale } from "./DietScale.ts";
import { RecipeContent } from "./RecipeContent.ts";

export class RecipeBases {
  constructor(private readonly links: BaseLinkRow[]) {}

  Names(): string[] {
    return this.links.flatMap(({ base }) => new RecipeContent(base).Names());
  }

  Diet(own: string | null): string | null {
    if (this.links.length === 0) return own;
    return new DietScale().Strictest([own, ...this.links.map(({ base }) => base.diet)].map((diet) => diet ?? "none"));
  }

  Times(prep: number | null, cook: number | null): Record<string, number> {
    if (this.links.length === 0) return {};
    return {
      prep_time_with_bases: this.links.reduce((total, { base }) => total + (base.prep_time ?? 0), prep ?? 0),
      cook_time_with_bases: this.links.reduce((total, { base }) => total + (base.cook_time ?? 0), cook ?? 0),
    };
  }

  Serialize(): Record<string, unknown>[] {
    return this.links.map(({ base, quantity }) => ({
      recipe_id: base.id,
      title: base.title,
      quantity,
      unit: base.yield_quantity === null ? "portions" : base.yield_unit,
      base_servings: base.servings,
      ...new RecipeContent(base).Serialize(),
    }));
  }
}
