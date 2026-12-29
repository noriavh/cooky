import { assertEquals, assertThrows } from "@std/assert";
import { CatalogEntry } from "../catalog/CatalogEntry.ts";
import { CatalogList } from "../catalog/CatalogList.ts";
import { Product } from "../products/Product.ts";
import { ProductAisle } from "../products/ProductAisle.ts";
import { ProductPlacement } from "../products/ProductPlacement.ts";
import { ProductShelf } from "../products/ProductShelf.ts";
import { IngredientLine } from "../recipes/IngredientLine.ts";
import { IngredientLines } from "../recipes/IngredientLines.ts";
import { Recipe } from "../recipes/Recipe.ts";
import { RecipeDrafts } from "../recipes/RecipeDrafts.ts";

const units = new CatalogList("Unité", [new CatalogEntry("u-g", "gramme", "g"), new CatalogEntry("u-cs", "cuillère à soupe", "c.s.")]);
const product = (id: string, name: string, aisle: string) =>
  new Product(id, name, new ProductPlacement(new ProductAisle(aisle, true), null, null, false));
const shelf = new ProductShelf([
  product("p-boeuf", "Bœuf haché", "Viande"),
  product("p-lait", "Lait", "Crèmerie"),
  product("p-saumon", "Saumon", "Poisson et fruits de mer"),
  product("p-oeuf", "Oeuf", "Autres"),
  product("p-carotte", "Carotte", "Fruits et légumes"),
]);
const lines = (...names: string[]) => new IngredientLines(shelf.Linked(names.map((name) => ({ name }))).map((found) => new IngredientLine({ name: found.Name() }, found, units)));

Deno.test("le régime suit l'ingrédient le moins restrictif", () => {
  assertEquals(lines("Carotte").Diet(), "vegan");
  assertEquals(lines("Carotte", "Lait").Diet(), "vegetarian");
  assertEquals(lines("Oeuf").Diet(), "vegetarian");
  assertEquals(lines("Lait", "Saumon").Diet(), "pescetarian");
  assertEquals(lines("Saumon", "boeuf hache").Diet(), "none");
});

Deno.test("un ingrédient est relié au produit du même nom, sans tenir compte des accents", () => {
  assertEquals(new IngredientLine({ name: "BOEUF HACHE", quantity: 500, unit: "g" }, shelf.Named("BOEUF HACHE")!, units).Serialize(), {
    quantity: 500,
    unit_id: "u-g",
    product_id: "p-boeuf",
  });
  assertThrows(() => lines("Carotte", "Topinambour"), Error, "Topinambour");
});

Deno.test("une unité inconnue est refusée en donnant les valeurs possibles", () => {
  assertThrows(() => units.IdOf("louche"), Error, "gramme (g), cuillère à soupe (c.s.)");
  assertEquals(units.IdOf("Cuillere a soupe"), "u-cs");
});

Deno.test("une unité est reconnue par son nom, son abréviation ou l'intitulé proposé", () => {
  for (const name of ["gramme", "g", "gramme (g)"]) assertEquals(units.IdOf(name), "u-g");
});

const ingredient = (name: string, quantity: number) => ({ quantity, product_id: name, units: null, shopping_products: { name } });
const blank = {
  description: null, difficulty: null, price_level: null, source_url: null, image_url: null, servings: 4,
  yield_quantity: null, yield_unit: null, recipe_bases: [], ingredients: [], prep_time: null, cook_time: null,
};
const dough = {
  ...blank, id: "dough", title: "Pâte à pizza", diet: "vegan", prep_time: 30, yield_quantity: 4, yield_unit: "pâtons", ingredients: [ingredient("Farine", 600)],
  steps: [{ content: "La veille", is_title: true }, { content: "Pétrir.", is_title: false }],
  ready_product: { id: "p-pate", name: "Pâte toute faite" }, ready_quantity: 4, ready_unit: null,
};
const cream = { ...blank, id: "cream", title: "Crème", diet: "vegetarian", ingredients: [ingredient("Lait", 1)] };
const pizza = new Recipe({
  ...blank, id: "pizza", title: "Pizza", recipe_type: "plat", diet: "vegan", prep_time: 15, ingredients: [ingredient("Tomate", 5)],
  recipe_bases: [{ quantity: 2, base: dough }, { quantity: 1, base: cream }],
}, "https://cooky.test");

Deno.test("une recette se trouve par le nom et les ingrédients de ses bases", () => {
  for (const query of ["pizza", "pâte", "farine", "tomate"]) assertEquals(pizza.Matches(query, undefined), true);
  assertEquals([pizza.Matches("poulet", undefined), pizza.Matches("farine", "base")], [false, false]);
});

Deno.test("le résumé tient compte des bases sans changer les temps de la recette", () => {
  const { diet, prep_time, prep_time_with_bases, cook_time_with_bases } = pizza.Summary();
  assertEquals([diet, prep_time, prep_time_with_bases, cook_time_with_bases], ["vegetarian", 15, 45, 0]);
});

Deno.test("une recette donne ses bases dans l'ordre, avec leurs titres et leur produit tout fait", () => {
  const [first, second] = pizza.Details().bases as Record<string, unknown>[];
  assertEquals([first.recipe_id, first.quantity, first.unit, second.unit], ["dough", 2, "pâtons", "portions"]);
  assertEquals(first.steps, [{ title: "La veille" }, "Pétrir."]);
  assertEquals(first.ready_product, { name: "Pâte toute faite", quantity: 4, unit: null, product_id: "p-pate" });
});

Deno.test("un brouillon transmet les bases, les titres et le produit tout fait", async () => {
  const catalog = { Units: () => Promise.resolve(units) };
  const products = { Shelf: () => Promise.resolve(shelf) };
  const drafts = new RecipeDrafts(catalog as never, products as never);
  const draft = (await drafts.Draft({ title: "Pizza", steps: [{ title: "La veille" }, "Pétrir."], bases: [{ recipe_id: "dough", quantity: 2 }] })).Serialize();
  assertEquals(draft, {
    p_fields: { title: "Pizza" }, p_ingredients: null, p_steps: [{ title: "La veille" }, "Pétrir."], p_tag_ids: null, p_bases: [{ base_id: "dough", quantity: 2 }],
  });
  const linked = (await drafts.Draft({ ready_product: { name: "lait", unit: "g", quantity: 400 } })).Serialize();
  assertEquals([linked.p_fields, linked.p_bases], [{ ready_product_id: "p-lait", ready_quantity: 400, ready_unit_id: "u-g" }, null]);
  assertEquals((await drafts.Draft({ ready_product: null })).Serialize().p_fields, { ready_product_id: null, ready_quantity: null, ready_unit_id: null });
});
