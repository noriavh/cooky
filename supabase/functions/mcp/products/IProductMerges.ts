import type { ProductMerge } from "./ProductMerge.ts";

export interface IProductMerges {
  Prepared(deletedId: string, keptId: string): Promise<ProductMerge>;
  Completed(mergeId: string, deletedName: string): Promise<ProductMerge>;
}
