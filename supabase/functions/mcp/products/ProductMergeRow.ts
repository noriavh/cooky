import type { ProductMergeSide } from "./ProductMergeSide.ts";

export interface ProductMergeRow {
  readonly merge_id: string;
  readonly source: ProductMergeSide;
  readonly target: ProductMergeSide;
  readonly recipes: number;
  readonly recipes_of_others: number;
  readonly shopping_items: number;
  readonly essentials: number;
  readonly source_months: number[];
  readonly target_months: number[];
  readonly months_copied: boolean;
  readonly pending_request: boolean;
}
