import type { SupabaseClient } from "@supabase/supabase-js";
import type { IAccount } from "../account/IAccount.ts";
import { DatabaseFailure } from "../shared/DatabaseFailure.ts";
import { PagedRows } from "../shared/PagedRows.ts";
import { QueryRows } from "../shared/QueryRows.ts";
import type { IRecipes } from "./IRecipes.ts";
import { Recipe } from "./Recipe.ts";
import type { RecipeDraft } from "./RecipeDraft.ts";
import type { RecipeRow } from "./RecipeRow.ts";

export class Recipes implements IRecipes {
  private readonly columns =
    "*, origins (name), ingredients (*, units (name), shopping_products (name)), steps (content, position), recipe_tags (tags (name))";

  constructor(
    private readonly client: SupabaseClient,
    private readonly account: IAccount,
    private readonly origin: string,
  ) {}

  async All(): Promise<Recipe[]> {
    const familyId = await this.account.FamilyId();
    const rows = await new PagedRows<RecipeRow>(
      "Lecture des recettes",
      (from, to) =>
        this.client.from("recipes")
          .select("*, ingredients (name, shopping_products (name))")
          .order("title").order("id").range(from, to),
    ).All();
    return rows.map((row) =>
      new Recipe(row, row.owner_id === this.account.UserId() || (familyId !== null && row.family_id === familyId), this.origin)
    );
  }

  async WithId(id: string): Promise<Recipe> {
    const rows = await new QueryRows<RecipeRow>(
      "Lecture de la recette",
      this.client.from("recipes").select(this.columns).eq("id", id)
        .order("position", { referencedTable: "ingredients" })
        .order("position", { referencedTable: "steps" }),
    ).All();
    if (rows.length === 0) throw new Error(`Aucune recette accessible avec l'identifiant ${id}`);
    return new Recipe(rows[0], await this.account.Owns(rows[0].owner_id, rows[0].family_id), this.origin);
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
    if (rows.length === 0) throw new Error("Tu n'as pas le droit de modifier cette recette");
    return this.WithId(id);
  }

  private async Saved(id: string | null, draft: RecipeDraft): Promise<Recipe> {
    const { data, error } = await this.client.rpc("save_recipe", { p_recipe_id: id, ...draft.Serialize() });
    if (error) throw new DatabaseFailure("Enregistrement de la recette", error.code, error.message);
    return this.WithId(data);
  }
}
