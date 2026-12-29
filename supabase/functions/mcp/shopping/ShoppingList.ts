import type { SupabaseClient } from "@supabase/supabase-js";
import { DatabaseFailure } from "../shared/DatabaseFailure.ts";
import { QueryRows } from "../shared/QueryRows.ts";
import { PagedRows } from "../shared/PagedRows.ts";
import type { IShoppingList } from "./IShoppingList.ts";
import { ShoppingItem } from "./ShoppingItem.ts";
import type { ShoppingItemRow } from "./ShoppingItemRow.ts";

export class ShoppingList implements IShoppingList {
  private readonly columns = "*, units (name), shopping_products (name, aisles (name))";

  constructor(private readonly client: SupabaseClient) {}

  async Items(): Promise<ShoppingItem[]> {
    const rows = await new PagedRows<ShoppingItemRow>(
      "Lecture de la liste de courses",
      (from, to) => this.client.from("shopping_list_items").select(this.columns).order("created_at").order("id").range(from, to),
    ).All();
    return this.ShoppingItems(rows);
  }

  async Added(entries: Record<string, unknown>[]): Promise<ShoppingItem[]> {
    const { error } = await this.client.rpc("add_shopping_items", { p_items: entries });
    if (error) throw new DatabaseFailure("Ajout à la liste de courses", error.code, error.message);
    const productIds = entries.map((entry) => entry.product_id);
    return (await this.Items()).filter((item) => item.IsAmong(productIds));
  }

  async Updated(id: string, fields: Record<string, unknown>): Promise<ShoppingItem> {
    const rows = await new QueryRows<ShoppingItemRow>(
      "Modification de la liste de courses",
      this.client.from("shopping_list_items").update(fields).eq("id", id).select(this.columns),
    ).All();
    if (rows.length === 0) throw new Error(`Aucun article de la liste de courses avec l'identifiant ${id}`);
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
