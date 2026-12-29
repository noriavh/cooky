import type { ProductRequest } from "../products/ProductRequest.ts";

export interface IngredientInput extends ProductRequest {
  readonly quantity?: number | null;
  readonly unit?: string | null;
}
