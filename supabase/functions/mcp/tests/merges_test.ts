import { assertEquals } from "@std/assert";
import { Product } from "../products/Product.ts";
import { ProductDuplicates } from "../products/ProductDuplicates.ts";
import { ProductMerge } from "../products/ProductMerge.ts";
import type { ProductMergeRow } from "../products/ProductMergeRow.ts";
import { ProductPlacement } from "../products/ProductPlacement.ts";

const side = (name: string, scope = "perso", aisle = "Viande", default_unit: string | null = null) => ({ id: name, name, scope, aisle, default_unit });
const row: ProductMergeRow = {
  merge_id: "m",
  source: side("Lasagne"),
  target: side("Lasagnes"),
  recipes: 2,
  recipes_of_others: 0,
  shopping_items: 1,
  essentials: 0,
  source_months: [],
  target_months: [],
  months_copied: false,
  pending_request: false,
};
const warnings = (changes: Partial<ProductMergeRow>) => new ProductMerge({ ...row, ...changes }).Preview().warnings as string[];

Deno.test("la suppression est toujours annoncée", () => {
  assertEquals(warnings({}), ["« Lasagne » sera supprimé définitivement, et remplacé partout par « Lasagnes »."]);
});

Deno.test("chaque conséquence a son avertissement", () => {
  const all = warnings({
    source: side("Lasagne", "global", "Surgelés", "gramme"),
    recipes_of_others: 3,
    source_months: [1, 2],
    target_months: [1],
    pending_request: true,
  });
  assertEquals(all.length, 7);
  assertEquals(warnings({ source_months: [1], months_copied: true }).length, 1);
  assertEquals(warnings({ source_months: [1], target_months: [1, 2] }).length, 1);
});

Deno.test("les doublons possibles sont regroupés", () => {
  const products = ["Epinard", "Épinards", "Carotte"].map((name) => new Product(name, name, "global", new ProductPlacement(null, null, null, null)));
  assertEquals(new ProductDuplicates(products).Groups().map((group) => group.map((product) => product.Name())), [["Epinard", "Épinards"]]);
});
