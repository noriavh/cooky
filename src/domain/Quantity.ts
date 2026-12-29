export class Quantity {
  constructor(
    private readonly amount: number | null,
    private readonly unit: string | null = null,
  ) {}

  Scaled(factor: number): Quantity {
    if (this.amount === null || factor === 1) return this;
    const scaled: number = this.amount * factor;
    return new Quantity(scaled, this.unit).Practical();
  }

  Practical(): Quantity {
    if (this.amount === null) return this;
    return new Quantity(this.amount < 20 ? this.Rounded(this.amount) : Math.round(this.amount), this.unit);
  }

  Label(): string {
    if (this.amount === null) return '';
    const written: string = String(this.Rounded(this.amount)).replace('.', ',');
    return this.unit ? `${written} ${this.unit}` : written;
  }

  Increased(): number {
    const current: number = this.amount ?? 0;
    return this.Rounded(current + (current >= 50 ? 25 : 1));
  }

  Decreased(): number {
    const current: number = this.amount ?? 1;
    if (current > 50) return this.Rounded(current - 25);
    return current > 1 ? this.Rounded(current - 1) : current;
  }

  private Rounded(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
