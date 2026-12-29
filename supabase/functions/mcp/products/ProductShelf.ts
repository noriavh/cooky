import { NormalizedText } from "../shared/NormalizedText.ts";
import type { Product } from "./Product.ts";

export class ProductShelf {
  constructor(private readonly products: Product[]) {}

  Matching(query: string, scope: string): Product[] {
    return this.products.filter((product) => product.Matches(query, scope));
  }

  Named(name: string): Product | undefined {
    return this.products.find((product) => new NormalizedText(product.Name()).Equals(name));
  }

  WithId(id: string): Product {
    const product = this.products.find((candidate) => candidate.Id() === id);
    if (!product) throw new Error(`Aucun produit accessible avec l'identifiant ${id}`);
    return product;
  }

  Linked(name: string, productId: string | undefined): Product | undefined {
    return productId ? this.WithId(productId) : this.Named(name);
  }
}
