export class ProductPlacement {
  constructor(
    private readonly aisleId: string | null,
    private readonly aisleName: string | null,
    private readonly unitId: string | null,
    private readonly unitName: string | null,
  ) {}

  AisleId(): string | null {
    return this.aisleId;
  }

  AisleName(): string {
    return this.aisleName ?? "";
  }

  UnitId(): string | null {
    return this.unitId;
  }

  Serialize(): Record<string, unknown> {
    return { aisle: this.aisleName, default_unit: this.unitName };
  }
}
