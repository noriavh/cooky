import { assertEquals } from "@std/assert";
import { CatalogEntry } from "../catalog/CatalogEntry.ts";
import { CatalogList } from "../catalog/CatalogList.ts";
import { Product } from "../products/Product.ts";
import { ProductPlacement } from "../products/ProductPlacement.ts";
import { ProductShelf } from "../products/ProductShelf.ts";
import { ShoppingEntry } from "../shopping/ShoppingEntry.ts";

const product = (id: string, name: string, aisle = "Fruits et légumes") =>
  new Product(id, name, "global", new ProductPlacement(`a-${aisle}`, aisle, null, null));
const shelf = new ProductShelf([
  product("carotte", "Carotte"),
  product("bananes", "Bananes"),
  product("poireau", "Poireau"),
  product("pois", "Pois chiches"),
  product("poivre", "Poivre"),
  product("lasagne", "Lasagne"),
  product("lasagnes", "Lasagnes"),
  product("creme", "Crème de coco"),
]);
const units = new CatalogList("Unité", []);
const aisles = new CatalogList("Rayon", [new CatalogEntry("a-autres", "Autres", "")]);
const names = (products: Product[]) => products.map((found) => found.Name());

Deno.test("un produit est reconnu au singulier comme au pluriel", () => {
  assertEquals(shelf.Named("carottes")?.Id(), "carotte");
  assertEquals(shelf.Named("Banane")?.Id(), "bananes");
  assertEquals(shelf.Named("poireaux")?.Id(), "poireau");
  assertEquals(shelf.Named("topinambours"), undefined);
});

Deno.test("le nom exact reste prioritaire", () => {
  assertEquals(shelf.Named("lasagnes")?.Id(), "lasagnes");
  assertEquals(shelf.Named("lasagne")?.Id(), "lasagne");
});

Deno.test("la recherche accepte le pluriel sans ramener des mots voisins", () => {
  assertEquals(names(shelf.Matching("carottes", "tous")), ["Carotte"]);
  assertEquals(names(shelf.Matching("pois", "tous")), ["Pois chiches"]);
  assertEquals(shelf.Matching("", "tous").length, 8);
  assertEquals(shelf.Matching("carottes", "perso"), []);
});

Deno.test("les produits proches partagent un mot porteur de sens", () => {
  assertEquals(names(shelf.Similar("carottes bio")), ["Carotte"]);
  assertEquals(names(shelf.Similar("sac de congélation")), []);
});

Deno.test("un article au pluriel prend le produit et son rayon", () => {
  assertEquals(new ShoppingEntry({ name: "carottes", quantity: 3 }, shelf, units, aisles).Serialize(), {
    name: "Carotte",
    product_id: "carotte",
    quantity: 3,
    unit_id: null,
    aisle_id: "a-Fruits et légumes",
  });
});
