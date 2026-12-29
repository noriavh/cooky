import { SingularWords } from "../shared/SingularWords.ts";
import type { Product } from "./Product.ts";

export class ProductDuplicates {
  constructor(private readonly products: Product[]) {}

  Groups(): Product[][] {
    const groups = new Map<string, Product[]>();
    for (const product of this.products) {
      const key = new SingularWords(product.Name()).Values().join(" ");
      groups.set(key, [...(groups.get(key) ?? []), product]);
    }
    return [...groups.values()].filter((group) => group.length > 1);
  }
}
