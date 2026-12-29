import type { IngredientLine } from "./IngredientLine.ts";
import { RecipeDiet } from "./RecipeDiet.ts";

export class IngredientLines {
  constructor(private readonly lines: IngredientLine[]) {}

  Diet(): string {
    return new RecipeDiet(this.lines).Value();
  }

  Serialize(): Record<string, unknown>[] {
    return this.lines.map((line) => line.Serialize());
  }
}
