import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { IRecipeDrafts } from "../recipes/IRecipeDrafts.ts";
import type { IRecipes } from "../recipes/IRecipes.ts";
import type { Recipe } from "../recipes/Recipe.ts";
import type { RecipeDraft } from "../recipes/RecipeDraft.ts";
import type { IToolset } from "./IToolset.ts";
import { JsonAnswer } from "./JsonAnswer.ts";
import { RecipeSchema } from "./RecipeSchema.ts";

export class RecipeWritingTools implements IToolset {
  constructor(
    private readonly recipes: IRecipes,
    private readonly drafts: IRecipeDrafts,
  ) {}

  Register(server: McpServer): void {
    const schema = new RecipeSchema();
    server.registerTool("create_recipe", {
      title: "Créer une recette",
      description:
        "Crée une recette pour l'utilisateur (partagée avec sa famille s'il en a une). Les ingrédients listés dans unlinked_ingredients n'ont pas de produit Cooky : chercher d'abord un produit proche avec search_products, sinon proposer de les créer avec create_product, puis relier la recette.",
      inputSchema: z.object({
        title: schema.Title(),
        ...schema.Fields(),
        ingredients: schema.Ingredients().min(1),
        steps: schema.Steps().min(1),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    }, async (input) => {
      const draft = await this.drafts.Draft(input);
      return this.Answer(await this.recipes.Created(draft), draft);
    });

    server.registerTool("update_recipe", {
      title: "Modifier une recette",
      description:
        "Modifie une recette. Seuls les champs fournis changent. Attention : ingredients, steps et tags remplacent toute la liste existante ; lire d'abord la recette avec get_recipe et renvoyer la liste complète.",
      inputSchema: z.object({
        recipe_id: z.uuid(),
        title: schema.Title().optional(),
        ...schema.Fields(),
        ingredients: schema.Ingredients().min(1).optional(),
        steps: schema.Steps().min(1).optional(),
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    }, async ({ recipe_id, ...input }) => {
      const draft = await this.drafts.Draft(input);
      return this.Answer(await this.recipes.Updated(recipe_id, draft), draft);
    });
  }

  private Answer(recipe: Recipe, draft: RecipeDraft) {
    return new JsonAnswer({ recipe: recipe.Details(), unlinked_ingredients: draft.UnlinkedIngredients() }).Result();
  }
}
