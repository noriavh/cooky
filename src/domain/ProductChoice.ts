import { ProductCatalog } from './ProductCatalog';

interface IShelved {
  name: string;
  aisles: { is_food: boolean };
}

export class ProductChoice<T extends IShelved> {
  constructor(
    private readonly products: T[],
    private readonly foodOnly: boolean,
  ) {}

  Matches(text: string, limit: number): T[] {
    return new ProductCatalog(this.products.filter((product) => this.Accepts(product))).Matches(text, limit);
  }

  Named(name: string): T | undefined {
    return new ProductCatalog(this.products).Named(name);
  }

  Refused(name: string): T | undefined {
    const known: T | undefined = this.Named(name);
    return known && !this.Accepts(known) ? known : undefined;
  }

  private Accepts(product: T): boolean {
    return !this.foodOnly || product.aisles.is_food;
  }
}
