import type { SupabaseClient } from "@supabase/supabase-js";
import type { IAccount } from "../account/IAccount.ts";
import { PagedRows } from "../shared/PagedRows.ts";
import { QueryRows } from "../shared/QueryRows.ts";
import type { IProducts } from "./IProducts.ts";
import { Product } from "./Product.ts";
import { ProductPlacement } from "./ProductPlacement.ts";
import type { ProductRow } from "./ProductRow.ts";
import { ProductShelf } from "./ProductShelf.ts";

export class Products implements IProducts {
  private readonly columns = "id, name, user_id, family_id, aisle_id, unit_id, aisles (name), units (name)";

  constructor(
    private readonly client: SupabaseClient,
    private readonly account: IAccount,
  ) {}

  async Shelf(): Promise<ProductShelf> {
    const rows = await new PagedRows<ProductRow>(
      "Lecture des produits",
      (from, to) =>
        this.client.from("shopping_products").select(this.columns)
          .order("family_id", { nullsFirst: true }).order("user_id", { nullsFirst: true }).order("name").order("id")
          .range(from, to),
    ).All();
    return new ProductShelf(rows.map((row) => this.Product(row)));
  }

  async Created(fields: Record<string, unknown>): Promise<Product> {
    const owner = { user_id: this.account.UserId(), family_id: await this.account.FamilyId() };
    const rows = await new QueryRows<ProductRow>(
      "Création du produit",
      this.client.from("shopping_products").insert({ ...fields, ...owner }).select(this.columns),
    ).All();
    return this.Product(rows[0]);
  }

  async Updated(id: string, fields: Record<string, unknown>): Promise<Product> {
    const rows = await new QueryRows<ProductRow>(
      "Modification du produit",
      this.client.from("shopping_products").update(fields).eq("id", id).select(this.columns),
    ).All();
    if (rows.length === 0) {
      throw new Error("Produit introuvable, ou produit global : seuls les administrateurs de Cooky peuvent modifier les produits globaux");
    }
    return this.Product(rows[0]);
  }

  private Product(row: ProductRow): Product {
    const placement = new ProductPlacement(row.aisle_id, row.aisles?.name ?? null, row.unit_id, row.units?.name ?? null);
    return new Product(row.id, row.name, this.Scope(row.user_id, row.family_id), placement);
  }

  private Scope(userId: string | null, familyId: string | null): string {
    if (familyId) return "famille";
    return userId ? "perso" : "global";
  }
}
