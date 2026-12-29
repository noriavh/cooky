import type { ProductAisle } from "./ProductAisle.ts";

export class ProductPlacement {
  constructor(
    private readonly aisle: ProductAisle,
    private readonly unitId: string | null,
    private readonly unitName: string | null,
    private readonly isAlwaysHome: boolean,
  ) {}

  Aisle(): ProductAisle {
    return this.aisle;
  }

  UnitId(): string | null {
    return this.unitId;
  }

  Serialize(): Record<string, unknown> {
    return { aisle: this.aisle.Name(), food: this.aisle.IsFood(), default_unit: this.unitName, always_at_home: this.isAlwaysHome };
  }
}
