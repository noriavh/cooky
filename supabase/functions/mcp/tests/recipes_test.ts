import { assertEquals, assertThrows } from "@std/assert";
import { CatalogEntry } from "../catalog/CatalogEntry.ts";
import { CatalogList } from "../catalog/CatalogList.ts";
import { Product } from "../products/Product.ts";
import { ProductPlacement } from "../products/ProductPlacement.ts";
import { ProductShelf } from "../products/ProductShelf.ts";
import { IngredientLine } from "../recipes/IngredientLine.ts";
import { IngredientLines } from "../recipes/IngredientLines.ts";

const units = new CatalogList("Unité", [new CatalogEntry("u-g", "gramme", "g"), new CatalogEntry("u-cs", "cuillère à soupe", "c.s.")]);
const product = (id: string, name: string, aisle: string) =>
  new Product(id, name, "global", new ProductPlacement(`a-${aisle}`, aisle, null, null));
const shelf = new ProductShelf([
  product("p-boeuf", "Bœuf haché", "Viande"),
  product("p-lait", "Lait", "Crèmerie"),
  product("p-saumon", "Saumon", "Poisson et fruits de mer"),
  product("p-oeuf", "Oeuf", "Autres"),
  product("p-carotte", "Carotte", "Fruits et légumes"),
]);
const lines = (...names: string[]) => new IngredientLines(names.map((name) => new IngredientLine({ name }, shelf, units)));

Deno.test("le régime suit l'ingrédient le moins restrictif", () => {
  assertEquals(lines("Carotte").Diet(), "vegan");
  assertEquals(lines("Carotte", "Lait").Diet(), "vegetarian");
  assertEquals(lines("Oeuf").Diet(), "vegetarian");
  assertEquals(lines("Lait", "Saumon").Diet(), "pescetarian");
  assertEquals(lines("Saumon", "boeuf hache").Diet(), "none");
});

Deno.test("un ingrédient est relié au produit du même nom, sans tenir compte des accents", () => {
  assertEquals(new IngredientLine({ name: "BOEUF HACHE", quantity: 500, unit: "g" }, shelf, units).Serialize(), {
    name: "Bœuf haché",
    quantity: 500,
    unit_id: "u-g",
    product_id: "p-boeuf",
  });
  assertEquals(lines("Carotte", "Topinambour").UnlinkedNames(), ["Topinambour"]);
});

Deno.test("une unité inconnue est refusée en donnant les valeurs possibles", () => {
  assertThrows(() => units.IdOf("louche"), Error, "gramme (g), cuillère à soupe (c.s.)");
  assertEquals(units.IdOf("Cuillere a soupe"), "u-cs");
});

Deno.test("une unité est reconnue par son nom, son abréviation ou l'intitulé proposé", () => {
  for (const name of ["gramme", "g", "gramme (g)"]) assertEquals(units.IdOf(name), "u-g");
});

Deno.test("un produit inaccessible est refusé", () => {
  assertThrows(() => new IngredientLine({ name: "Lait", product_id: "autre" }, shelf, units).Serialize(), Error, "Aucun produit accessible");
});
