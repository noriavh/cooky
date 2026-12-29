import type { BaseLinkRow } from "./BaseLinkRow.ts";
import type { BaseRow } from "./BaseRow.ts";

export interface RecipeRow extends BaseRow {
  readonly description: string | null;
  readonly recipe_type: string;
  readonly difficulty: string | null;
  readonly price_level: string | null;
  readonly source_url: string | null;
  readonly image_url: string | null;
  readonly origins?: { readonly name: string } | null;
  readonly recipe_tags?: { readonly tags: { readonly name: string } | null }[];
  readonly recipe_bases: BaseLinkRow[];
  readonly used_in?: { readonly recipe: { readonly id: string; readonly title: string } }[];
}
