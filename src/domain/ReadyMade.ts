import { Quantity } from './Quantity';
import type { BaseRecipe } from './Rows';

export class ReadyMade {
  constructor(private readonly base: Pick<BaseRecipe, 'ready_product' | 'ready_quantity' | 'ready_unit'>) {}

  Quantity(factor: number): number | null {
    if (this.base.ready_quantity === null) return null;
    const exact: number = this.base.ready_quantity * factor;
    return this.base.ready_unit?.is_measured ? exact : Math.ceil(Math.round(exact * 1000) / 1000);
  }

  Label(factor: number): string {
    const unit: string | null = this.base.ready_unit?.abbreviation ?? this.base.ready_unit?.name ?? null;
    const amount: string = new Quantity(this.Quantity(factor), unit).Practical().Label();
    return [this.base.ready_product?.name, amount].filter(Boolean).join(', ');
  }
}
