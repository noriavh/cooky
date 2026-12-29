import type { Aisle, Diet, ProductSummary } from './Rows';

export class DietScale {
  private readonly order: Diet[] = ['vegan', 'vegetarian', 'pescetarian', 'none'];

  constructor(private readonly aisles: Pick<Aisle, 'id' | 'name'>[]) {}

  Accepts(wanted: Diet, recipe: Diet | null): boolean {
    return this.order.indexOf(recipe ?? 'none') <= this.order.indexOf(wanted);
  }

  Of(products: ProductSummary[]): Diet {
    let strictest: number = 0;
    for (const product of products) {
      strictest = Math.max(strictest, this.order.indexOf(this.DietOf(product)));
    }
    return this.order[strictest];
  }

  private DietOf(product: ProductSummary): Diet {
    const aisle: string = this.aisles.find((candidate) => candidate.id === product.aisle_id)?.name.toLowerCase() ?? '';
    if (aisle === 'viande' || aisle === 'charcuterie') return 'none';
    if (aisle === 'poisson et fruits de mer') return 'pescetarian';
    if (aisle === 'crèmerie' || aisle === 'produits laitiers') return 'vegetarian';
    return /oeuf|œuf/i.test(product.name) ? 'vegetarian' : 'vegan';
  }
}
