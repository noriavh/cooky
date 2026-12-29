import { NormalizedText } from "../shared/NormalizedText.ts";
import { SingularWords } from "../shared/SingularWords.ts";
import type { Product } from "./Product.ts";
import type { ProductRequest } from "./ProductRequest.ts";

export class ProductShelf {
  constructor(private readonly products: Product[]) {}

  Matching(query: string): Product[] {
    return this.products.filter((product) => product.Matches(query));
  }

  Named(name: string): Product | undefined {
    return this.products.find((product) => new NormalizedText(product.Name()).Equals(name)) ??
      this.products.find((product) => new SingularWords(product.Name()).Equals(name));
  }

  Similar(name: string): Product[] {
    const words = new SingularWords(name);
    return this.products
      .filter((product) => words.SharedCount(product.Name()) > 0)
      .sort((one, other) =>
        words.SharedCount(other.Name()) - words.SharedCount(one.Name()) || one.Name().length - other.Name().length
      )
      .slice(0, 5);
  }

  Linked(requests: ProductRequest[]): Product[] {
    const found = requests.map((request) => request.product_id ? this.WithId(request.product_id) : this.Named(request.name));
    const missing = requests.filter((_, index) => !found[index]).map((request) => this.Suggestion(request.name));
    if (missing.length > 0) {
      throw new Error(
        `Rien n'a été enregistré : ces noms ne correspondent à aucun produit Cooky. ${missing.join(" ")} Utiliser un produit proche s'il convient, sinon le créer avec create_product, puis recommencer.`,
      );
    }
    return found.filter((product) => product !== undefined);
  }

  LinkedFood(requests: ProductRequest[]): Product[] {
    const linked = this.Linked(requests);
    const refused = linked.filter((product) => !product.Placement().Aisle().IsFood());
    if (refused.length > 0) {
      const named = refused.map((product) => `« ${product.Name()} » (${product.Placement().Aisle().Name()})`);
      throw new Error(`Rien n'a été enregistré : une recette ne prend que des produits d'un rayon alimentaire, ce qui exclut ${named.join(", ")}.`);
    }
    return linked;
  }

  private WithId(id: string): Product {
    const product = this.products.find((candidate) => candidate.Id() === id);
    if (!product) throw new Error(`Aucun produit avec l'identifiant ${id}`);
    return product;
  }

  private Suggestion(name: string): string {
    const similar = this.Similar(name).map((product) => `${product.Name()} [${product.Id()}]`);
    return `« ${name} » (${similar.length > 0 ? `proches : ${similar.join(", ")}` : "aucun produit proche"}).`;
  }
}
