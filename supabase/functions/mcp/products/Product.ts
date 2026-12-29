import { NormalizedText } from "../shared/NormalizedText.ts";
import { SingularWords } from "../shared/SingularWords.ts";
import type { ProductPlacement } from "./ProductPlacement.ts";

export class Product {
  constructor(
    private readonly id: string,
    private readonly name: string,
    private readonly scope: string,
    private readonly placement: ProductPlacement,
  ) {}

  Id(): string {
    return this.id;
  }

  Name(): string {
    return this.name;
  }

  Placement(): ProductPlacement {
    return this.placement;
  }

  Matches(query: string, scope: string): boolean {
    if (scope !== "tous" && scope !== this.scope) return false;
    return new NormalizedText(this.name).Includes(query) || new SingularWords(this.name).Includes(query);
  }

  Serialize(): Record<string, unknown> {
    return { id: this.id, name: this.name, scope: this.scope, ...this.placement.Serialize() };
  }
}
