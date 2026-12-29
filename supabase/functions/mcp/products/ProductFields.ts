import type { ICatalog } from "../catalog/ICatalog.ts";
import type { ProductInput } from "./ProductInput.ts";

export class ProductFields {
  constructor(
    private readonly input: ProductInput,
    private readonly catalog: ICatalog,
  ) {}

  async Serialize(): Promise<Record<string, unknown>> {
    const { name, aisle, default_unit, always_at_home } = this.input;
    return {
      ...(name === undefined ? {} : { name }),
      ...(aisle === undefined ? {} : { aisle_id: (await this.catalog.Aisles()).IdOf(aisle) }),
      ...(default_unit === undefined ? {} : { unit_id: default_unit && (await this.catalog.Units()).IdOf(default_unit) }),
      ...(always_at_home === undefined ? {} : { is_always_home: always_at_home }),
    };
  }
}
