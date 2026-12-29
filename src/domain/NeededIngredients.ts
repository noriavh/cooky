import type { NeededLine } from './NeededBases';
import { Quantity } from './Quantity';
import type { Aisle } from './Rows';

export interface NeededProduct {
  id: string;
  name: string;
  amount: string;
  isAlwaysHome: boolean;
}

export interface NeededAisle {
  id: string;
  name: string;
  products: NeededProduct[];
}

export class NeededIngredients {
  constructor(
    private readonly lines: NeededLine[],
    private readonly aisles: Aisle[],
  ) {}

  Aisles(): NeededAisle[] {
    const groups: NeededLine[][] = this.Groups();
    return this.aisles
      .map((aisle) => ({ id: aisle.id, name: aisle.name, products: this.Products(groups, aisle.id) }))
      .filter((aisle) => aisle.products.length > 0);
  }

  private Groups(): NeededLine[][] {
    const groups: Map<string, NeededLine[]> = new Map();
    for (const line of this.lines) {
      groups.set(line.product.id, [...(groups.get(line.product.id) ?? []), line]);
    }
    return [...groups.values()];
  }

  private Products(groups: NeededLine[][], aisleId: string): NeededProduct[] {
    return groups
      .filter(([first]) => first.product.aisle_id === aisleId)
      .map((group) => this.Product(group))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  private Product(group: NeededLine[]): NeededProduct {
    const { id, name, is_always_home } = group[0].product;
    return { id, name, amount: this.Amount(group), isAlwaysHome: is_always_home };
  }

  private Amount(group: NeededLine[]): string {
    const sums: Map<string, number> = new Map();
    for (const { quantity, unit } of group) {
      if (quantity === null) continue;
      const written: string = unit?.abbreviation ?? unit?.name ?? '';
      sums.set(written, (sums.get(written) ?? 0) + quantity);
    }
    return [...sums].map(([unit, sum]) => new Quantity(sum, unit || null).Practical().Label()).join(' + ');
  }
}
