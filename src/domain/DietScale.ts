import type { Aisle, Diet, ProductSummary } from './Rows';

export class DietScale {
  private readonly order: Diet[] = ['vegan', 'vegetarian', 'pescetarian', 'none'];

  constructor(private readonly aisles: Pick<Aisle, 'id' | 'name'>[]) {}

  Accepts(wanted: Diet, recipe: Diet | null): boolean {
    return this.order.indexOf(recipe ?? 'none') <= this.order.indexOf(wanted);
  }

  Strictest(diets: (Diet | null)[]): Diet {
    return this.order[Math.max(0, ...diets.map((diet) => this.order.indexOf(diet ?? 'none')))];
  }

  Of(products: ProductSummary[]): Diet {
    return this.Strictest(products.map((product) => this.DietOf(product)));
  }

  private DietOf(product: ProductSummary): Diet {
    const aisle: string = this.aisles.find((candidate) => candidate.id === product.aisle_id)?.name.toLowerCase() ?? '';
    if (aisle === 'viande' || aisle === 'charcuterie') return 'none';
    if (aisle === 'poisson et fruits de mer') return 'pescetarian';
    if (aisle === 'crèmerie' || aisle === 'produits laitiers') return 'vegetarian';
    return /oeuf|œuf/i.test(product.name) ? 'vegetarian' : 'vegan';
  }
}
