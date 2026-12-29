import type { SupabaseClient } from "@supabase/supabase-js";
import { PagedRows } from "../shared/PagedRows.ts";
import { QueryRows } from "../shared/QueryRows.ts";
import type { IProducts } from "./IProducts.ts";
import { Product } from "./Product.ts";
import { ProductAisle } from "./ProductAisle.ts";
import { ProductPlacement } from "./ProductPlacement.ts";
import type { ProductRow } from "./ProductRow.ts";
import { ProductShelf } from "./ProductShelf.ts";

export class Products implements IProducts {
  private readonly columns = "id, name, unit_id, is_always_home, aisles (name, is_food), units (name)";

  constructor(private readonly client: SupabaseClient) {}

  async Shelf(): Promise<ProductShelf> {
    const rows = await new PagedRows<ProductRow>(
      "Lecture des produits",
      (from, to) =>
        this.client.from("shopping_products").select(this.columns).order("name").order("id").range(from, to),
    ).All();
    return new ProductShelf(rows.map((row) => this.Product(row)));
  }

  async Created(fields: Record<string, unknown>): Promise<Product> {
    const rows = await new QueryRows<ProductRow>(
      "Création du produit",
      this.client.from("shopping_products").insert(fields).select(this.columns),
    ).All();
    return this.Product(rows[0]);
  }

  async Updated(id: string, fields: Record<string, unknown>): Promise<Product> {
    const rows = await new QueryRows<ProductRow>(
      "Modification du produit",
      this.client.from("shopping_products").update(fields).eq("id", id).select(this.columns),
    ).All();
    if (rows.length === 0) throw new Error(`Aucun produit avec l'identifiant ${id}`);
    return this.Product(rows[0]);
  }

  private Product(row: ProductRow): Product {
    const placement = new ProductPlacement(new ProductAisle(row.aisles.name, row.aisles.is_food), row.unit_id, row.units?.name ?? null, row.is_always_home);
    return new Product(row.id, row.name, placement);
  }
}
