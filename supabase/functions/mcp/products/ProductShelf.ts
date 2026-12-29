import { NormalizedText } from "../shared/NormalizedText.ts";
import { SingularWords } from "../shared/SingularWords.ts";
import type { Product } from "./Product.ts";

export class ProductShelf {
  constructor(private readonly products: Product[]) {}

  Matching(query: string, scope: string): Product[] {
    return this.products.filter((product) => product.Matches(query, scope));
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

  WithId(id: string): Product {
    const product = this.products.find((candidate) => candidate.Id() === id);
    if (!product) throw new Error(`Aucun produit accessible avec l'identifiant ${id}`);
    return product;
  }

  Linked(name: string, productId: string | undefined): Product | undefined {
    return productId ? this.WithId(productId) : this.Named(name);
  }
}
