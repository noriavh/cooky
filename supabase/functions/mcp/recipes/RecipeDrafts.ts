import type { ICatalog } from "../catalog/ICatalog.ts";
import type { IProducts } from "../products/IProducts.ts";
import type { IngredientInput } from "./IngredientInput.ts";
import { IngredientLine } from "./IngredientLine.ts";
import { IngredientLines } from "./IngredientLines.ts";
import type { IRecipeDrafts } from "./IRecipeDrafts.ts";
import { RecipeDraft } from "./RecipeDraft.ts";
import type { RecipeInput } from "./RecipeInput.ts";

export class RecipeDrafts implements IRecipeDrafts {
  constructor(
    private readonly catalog: ICatalog,
    private readonly products: IProducts,
  ) {}

  async Draft(input: RecipeInput): Promise<RecipeDraft> {
    const { origin, tags, ingredients, steps, ...fields } = input;
    return new RecipeDraft(
      origin === undefined ? fields : { ...fields, origin_id: await this.OriginId(origin) },
      ingredients && (await this.Lines(ingredients)),
      steps,
      tags && (await this.TagIds(tags)),
    );
  }

  private async OriginId(origin: string | null): Promise<string | null> {
    return origin === null ? null : (await this.catalog.Origins()).IdOf(origin);
  }

  private async TagIds(tags: string[]): Promise<string[]> {
    const known = await this.catalog.Tags();
    return tags.map((tag) => known.IdOf(tag));
  }

  private async Lines(ingredients: IngredientInput[]): Promise<IngredientLines> {
    const [shelf, units] = await Promise.all([this.products.Shelf(), this.catalog.Units()]);
    const products = shelf.LinkedFood(ingredients);
    return new IngredientLines(ingredients.map((ingredient, index) => new IngredientLine(ingredient, products[index], units)));
  }
}
