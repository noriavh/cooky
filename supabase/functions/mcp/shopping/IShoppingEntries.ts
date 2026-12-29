import type { ShoppingItemInput } from "./ShoppingItemInput.ts";
import type { ShoppingItemChange } from "./ShoppingItemChange.ts";

export interface IShoppingEntries {
  Entries(inputs: ShoppingItemInput[]): Promise<Record<string, unknown>[]>;
  Changes(change: ShoppingItemChange): Promise<Record<string, unknown>>;
}
