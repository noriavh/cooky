import type { SupabaseClient } from "@supabase/supabase-js";
import { QueryRows } from "../shared/QueryRows.ts";
import { CatalogEntry } from "./CatalogEntry.ts";
import { CatalogList } from "./CatalogList.ts";
import type { CatalogRow } from "./CatalogRow.ts";
import type { ICatalog } from "./ICatalog.ts";

export class Catalog implements ICatalog {
  constructor(private readonly client: SupabaseClient) {}

  Units(): Promise<CatalogList> {
    return this.List("Unité", "units", "name");
  }

  Aisles(): Promise<CatalogList> {
    return this.List("Rayon", "aisles", "position");
  }

  async NonFoodAisles(): Promise<CatalogList> {
    return this.Entries("Rayon", (await this.Rows("aisles", "position")).filter((row) => row.is_food === false));
  }

  Origins(): Promise<CatalogList> {
    return this.List("Origine", "origins", "name");
  }

  Tags(): Promise<CatalogList> {
    return this.List("Tag", "tags", "name");
  }

  private async List(label: string, table: string, order: string): Promise<CatalogList> {
    return this.Entries(label, await this.Rows(table, order));
  }

  private Rows(table: string, order: string): Promise<CatalogRow[]> {
    return new QueryRows<CatalogRow>(`Lecture de la table ${table}`, this.client.from(table).select("*").order(order)).All();
  }

  private Entries(label: string, rows: CatalogRow[]): CatalogList {
    return new CatalogList(label, rows.map((row) => new CatalogEntry(row.id, row.name, row.abbreviation ?? "")));
  }
}
