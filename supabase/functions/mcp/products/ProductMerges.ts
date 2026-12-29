import type { SupabaseClient } from "@supabase/supabase-js";
import { DatabaseFailure } from "../shared/DatabaseFailure.ts";
import type { IProductMerges } from "./IProductMerges.ts";
import { ProductMerge } from "./ProductMerge.ts";

export class ProductMerges implements IProductMerges {
  constructor(private readonly client: SupabaseClient) {}

  Prepared(deletedId: string, keptId: string): Promise<ProductMerge> {
    return this.Merge("Aperçu de la fusion", "preview_product_merge", { p_source_id: deletedId, p_target_id: keptId });
  }

  Completed(mergeId: string, deletedName: string): Promise<ProductMerge> {
    return this.Merge("Fusion des produits", "merge_products", { p_merge_id: mergeId, p_deleted_name: deletedName });
  }

  private async Merge(action: string, procedure: string, parameters: Record<string, unknown>): Promise<ProductMerge> {
    const { data, error } = await this.client.rpc(procedure, parameters);
    if (error) throw new DatabaseFailure(action, error.code, error.message);
    return new ProductMerge(data);
  }
}
