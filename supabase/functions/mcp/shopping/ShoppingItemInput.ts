import type { ProductRequest } from "../products/ProductRequest.ts";

export interface ShoppingItemInput extends ProductRequest {
  readonly quantity?: number | null;
  readonly unit?: string | null;
}
