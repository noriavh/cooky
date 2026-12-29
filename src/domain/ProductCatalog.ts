import { SearchText } from './SearchText';

interface INamed {
  name: string;
}

export class ProductCatalog<T extends INamed> {
  constructor(private readonly products: T[]) {}

  Matches(text: string, limit: number): T[] {
    const searched: SearchText = new SearchText(text);
    if (searched.IsEmpty()) return [];
    return this.products
      .filter((product) => searched.IsWithin(product.name))
      .sort((a, b) => this.Rank(searched, a) - this.Rank(searched, b) || a.name.localeCompare(b.name, 'fr'))
      .slice(0, limit);
  }

  Named(name: string): T | undefined {
    const searched: SearchText = new SearchText(name);
    return this.products.find((product) => searched.Names(product.name));
  }

  private Rank(searched: SearchText, product: T): number {
    if (searched.Names(product.name)) return 0;
    return (searched.Starts(product.name) ? 100 : 1000) + product.name.length;
  }
}
