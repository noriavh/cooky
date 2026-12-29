import type { ShoppingItem } from "./ShoppingItem.ts";

export interface IShoppingList {
  Items(): Promise<ShoppingItem[]>;
  Added(entries: Record<string, unknown>[]): Promise<ShoppingItem[]>;
  Updated(id: string, fields: Record<string, unknown>): Promise<ShoppingItem>;
  Removed(ids: string[]): Promise<ShoppingItem[]>;
}
