import type { SupabaseClient } from "@supabase/supabase-js";
import type { IAccount } from "../account/IAccount.ts";
import { QueryRows } from "../shared/QueryRows.ts";
import { PagedRows } from "../shared/PagedRows.ts";
import type { IShoppingList } from "./IShoppingList.ts";
import { ShoppingItem } from "./ShoppingItem.ts";
import type { ShoppingItemRow } from "./ShoppingItemRow.ts";

export class ShoppingList implements IShoppingList {
  private readonly columns = "*, units (name), aisles (name)";

  constructor(
    private readonly client: SupabaseClient,
    private readonly account: IAccount,
  ) {}

  async Items(): Promise<ShoppingItem[]> {
    const familyId = await this.account.FamilyId();
    const rows = await new PagedRows<ShoppingItemRow>("Lecture de la liste de courses", (from, to) => {
      const items = this.client.from("shopping_list_items").select(this.columns).order("created_at").order("id").range(from, to);
      return familyId ? items.eq("family_id", familyId) : items.eq("user_id", this.account.UserId()).is("family_id", null);
    }).All();
    return this.ShoppingItems(rows);
  }

  async Added(entries: Record<string, unknown>[]): Promise<ShoppingItem[]> {
    const owner = { user_id: this.account.UserId(), family_id: await this.account.FamilyId() };
    return this.ShoppingItems(
      await new QueryRows<ShoppingItemRow>(
        "Ajout à la liste de courses",
        this.client.from("shopping_list_items").insert(entries.map((entry) => ({ ...entry, ...owner }))).select(this.columns),
      ).All(),
    );
  }

  async Updated(id: string, fields: Record<string, unknown>): Promise<ShoppingItem> {
    const rows = await new QueryRows<ShoppingItemRow>(
      "Modification de la liste de courses",
      this.client.from("shopping_list_items").update(fields).eq("id", id).select(this.columns),
    ).All();
    if (rows.length === 0) throw new Error(`Aucun article de ta liste de courses avec l'identifiant ${id}`);
    return new ShoppingItem(rows[0]);
  }

  async Removed(ids: string[]): Promise<ShoppingItem[]> {
    return this.ShoppingItems(
      await new QueryRows<ShoppingItemRow>(
        "Retrait de la liste de courses",
        this.client.from("shopping_list_items").delete().in("id", ids).select(this.columns),
      ).All(),
    );
  }

  private ShoppingItems(rows: ShoppingItemRow[]): ShoppingItem[] {
    return rows.map((row) => new ShoppingItem(row));
  }
}
