import type { IngredientLine } from "./IngredientLine.ts";
import { RecipeDiet } from "./RecipeDiet.ts";

export class IngredientLines {
  constructor(private readonly lines: IngredientLine[]) {}

  Diet(): string {
    return new RecipeDiet(this.lines).Value();
  }

  UnlinkedNames(): string[] {
    return this.lines.filter((line) => !line.IsLinked()).map((line) => line.Name());
  }

  Serialize(): Record<string, unknown>[] {
    return this.lines.map((line) => line.Serialize());
  }
}
