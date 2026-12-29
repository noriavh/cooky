import type { NeededAisle, NeededProduct } from './NeededIngredients';

export class ShoppingPick {
  constructor(
    private readonly aisles: NeededAisle[],
    private readonly choices: Record<string, boolean> = {},
  ) {}

  IsPicked(product: NeededProduct): boolean {
    return this.choices[product.id] ?? !product.isAlwaysHome;
  }

  Count(): number {
    return this.Products().filter((product) => this.IsPicked(product)).length;
  }

  Excluded(): string[] {
    return this.Products().filter((product) => !this.IsPicked(product)).map((product) => product.id);
  }

  private Products(): NeededProduct[] {
    return this.aisles.flatMap((aisle) => aisle.products);
  }
}
