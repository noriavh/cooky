import type { Recipe } from "./Recipe.ts";
import type { RecipeDraft } from "./RecipeDraft.ts";

export interface IRecipes {
  All(): Promise<Recipe[]>;
  WithId(id: string): Promise<Recipe>;
  Created(draft: RecipeDraft): Promise<Recipe>;
  Updated(id: string, draft: RecipeDraft): Promise<Recipe>;
  Illustrated(id: string, imageUrl: string): Promise<Recipe>;
}
