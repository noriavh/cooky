import { assertEquals, assertThrows } from "@std/assert";
import { CatalogEntry } from "../catalog/CatalogEntry.ts";
import { CatalogList } from "../catalog/CatalogList.ts";
import { Product } from "../products/Product.ts";
import { ProductAisle } from "../products/ProductAisle.ts";
import { ProductPlacement } from "../products/ProductPlacement.ts";
import { ProductShelf } from "../products/ProductShelf.ts";
import { ShoppingEntry } from "../shopping/ShoppingEntry.ts";

const product = (id: string, name: string, aisle = "Fruits et légumes", isFood = true) =>
  new Product(id, name, new ProductPlacement(new ProductAisle(aisle, isFood), "u-kg", "kilogramme", false));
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
const units = new CatalogList("Unité", [new CatalogEntry("u-kg", "kilogramme", "kg")]);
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
  assertEquals(names(shelf.Matching("carottes")), ["Carotte"]);
  assertEquals(names(shelf.Matching("pois")), ["Pois chiches"]);
  assertEquals(shelf.Matching("").length, 8);
});

Deno.test("les produits proches partagent un mot porteur de sens", () => {
  assertEquals(names(shelf.Similar("carottes bio")), ["Carotte"]);
  assertEquals(names(shelf.Similar("sac de congélation")), []);
});

Deno.test("un article prend l'unité habituelle seulement si une quantité est donnée", () => {
  const entry = (input: { quantity?: number; unit?: string }) => new ShoppingEntry({ name: "carottes", ...input }, shelf.Named("carottes")!, units).Serialize();
  assertEquals(entry({ quantity: 3 }), { product_id: "carotte", quantity: 3, unit_id: "u-kg" });
  assertEquals(entry({}), { product_id: "carotte", quantity: 1, unit_id: null });
});

Deno.test("un nom sans produit est refusé, avec les produits proches", () => {
  assertEquals(names(shelf.Linked([{ name: "carottes" }, { name: "x", product_id: "pois" }])), ["Carotte", "Pois chiches"]);
  assertThrows(() => shelf.Linked([{ name: "Banane" }, { name: "Carottes bio" }, { name: "Topinambour" }]), Error, "« Carottes bio » (proches : Carotte [carotte]). « Topinambour » (aucun produit proche).");
  assertThrows(() => shelf.Linked([{ name: "Lait", product_id: "autre" }]), Error, "Aucun produit avec l'identifiant autre");
});

Deno.test("une recette refuse un produit d'un rayon non alimentaire, pas la liste de courses", () => {
  const mixed = new ProductShelf([product("carotte", "Carotte"), product("eponge", "Éponge", "Hygiène et entretien", false)]);
  assertEquals(names(mixed.Linked([{ name: "éponges" }])), ["Éponge"]);
  assertEquals(names(mixed.LinkedFood([{ name: "carottes" }])), ["Carotte"]);
  assertThrows(() => mixed.LinkedFood([{ name: "carottes" }, { name: "éponges" }]), Error, "« Éponge » (Hygiène et entretien)");
});
