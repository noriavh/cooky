import type { SupabaseClient } from "@supabase/supabase-js";
import { DatabaseFailure } from "../shared/DatabaseFailure.ts";
import { PagedRows } from "../shared/PagedRows.ts";
import { QueryRows } from "../shared/QueryRows.ts";
import type { IRecipes } from "./IRecipes.ts";
import { Recipe } from "./Recipe.ts";
import type { RecipeDraft } from "./RecipeDraft.ts";
import type { RecipeRow } from "./RecipeRow.ts";

export class Recipes implements IRecipes {
  private readonly content =
    "*, ingredients (*, units (name), shopping_products (name)), steps (content, position, is_title), ready_product:shopping_products!recipes_ready_product_id_fkey (id, name), ready_unit:units!recipes_ready_unit_id_fkey (name)";
  private readonly bases = "recipe_bases!recipe_bases_recipe_id_fkey";
  private readonly base = "base:recipes!recipe_bases_base_id_fkey";
  private readonly users = "used_in:recipe_bases!recipe_bases_base_id_fkey (recipe:recipes!recipe_bases_recipe_id_fkey (id, title))";

  constructor(
    private readonly client: SupabaseClient,
    private readonly origin: string,
  ) {}

  async All(): Promise<Recipe[]> {
    const rows = await new PagedRows<RecipeRow>(
      "Lecture des recettes",
      (from, to) =>
        this.client.from("recipes")
          .select(`*, ingredients (shopping_products (name)), ${this.bases} (quantity, ${this.base} (*, ingredients (shopping_products (name))))`)
          .order("title").order("id").range(from, to),
    ).All();
    return rows.map((row) => new Recipe(row, this.origin));
  }

  async WithId(id: string): Promise<Recipe> {
    const rows = await new QueryRows<RecipeRow>(
      "Lecture de la recette",
      this.client.from("recipes")
        .select(`${this.content}, origins (name), recipe_tags (tags (name)), ${this.bases} (quantity, position, ${this.base} (${this.content})), ${this.users}`)
        .eq("id", id)
        .order("position", { referencedTable: "ingredients" })
        .order("position", { referencedTable: "steps" })
        .order("position", { referencedTable: "recipe_bases" })
        .order("position", { referencedTable: "recipe_bases.base.ingredients" })
        .order("position", { referencedTable: "recipe_bases.base.steps" }),
    ).All();
    if (rows.length === 0) throw new Error(`Aucune recette avec l'identifiant ${id}`);
    return new Recipe(rows[0], this.origin);
  }

  Created(draft: RecipeDraft): Promise<Recipe> {
    return this.Saved(null, draft);
  }

  Updated(id: string, draft: RecipeDraft): Promise<Recipe> {
    return this.Saved(id, draft);
  }

  async Illustrated(id: string, imageUrl: string): Promise<Recipe> {
    const rows = await new QueryRows<{ id: string }>(
      "Modification de la photo",
      this.client.from("recipes").update({ image_url: imageUrl }).eq("id", id).select("id"),
    ).All();
    if (rows.length === 0) throw new Error(`Aucune recette avec l'identifiant ${id}`);
    return this.WithId(id);
  }

  private async Saved(id: string | null, draft: RecipeDraft): Promise<Recipe> {
    const { data, error } = await this.client.rpc("save_recipe", { p_recipe_id: id, ...draft.Serialize() });
    if (error) throw new DatabaseFailure("Enregistrement de la recette", error.code, error.message);
    return this.WithId(data);
  }
}
