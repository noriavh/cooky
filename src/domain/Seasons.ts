import type { Ingredient, Product } from './Rows';

export class Seasons {
  constructor(
    private readonly products: Pick<Product, 'id' | 'product_seasons'>[],
    private readonly month: number,
  ) {}

  IsProductInSeason(productId: string): boolean {
    return this.Months(productId).includes(this.month);
  }

  AreInSeason(ingredients: Pick<Ingredient, 'product_id'>[]): boolean {
    const seasonal: string[] = ingredients
      .map((ingredient) => ingredient.product_id)
      .filter((productId) => this.Months(productId).length > 0);
    return seasonal.every((productId) => this.IsProductInSeason(productId));
  }

  private Months(productId: string): number[] {
    const product = this.products.find((candidate) => candidate.id === productId);
    return product?.product_seasons.map((season) => season.month) ?? [];
  }
}
