import type { Product } from "./Product.ts";
import type { ProductShelf } from "./ProductShelf.ts";

export interface IProducts {
  Shelf(): Promise<ProductShelf>;
  Created(fields: Record<string, unknown>): Promise<Product>;
  Updated(id: string, fields: Record<string, unknown>): Promise<Product>;
}
