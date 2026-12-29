import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { IRecipeDrafts } from "../recipes/IRecipeDrafts.ts";
import type { IRecipes } from "../recipes/IRecipes.ts";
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
        "Crée une recette. Chaque ingrédient doit être un produit Cooky existant, d'un rayon alimentaire : sinon la recette est refusée, et la réponse nomme les produits manquants avec les plus proches. Mettre les précisions (haché, à température ambiante) dans les étapes, pas dans le nom de l'ingrédient. Quand une préparation existe déjà comme recette (pâte, sauce), la mettre dans bases plutôt que recopier ses ingrédients et ses étapes. Une base ne peut pas contenir d'autres bases.",
      inputSchema: z.object({
        title: schema.Title(),
        ...schema.Fields(),
        ingredients: schema.Ingredients().default([]),
        steps: schema.Steps().min(1),
      }).refine(({ ingredients, bases }) => ingredients.length > 0 || bases?.length, "Une recette a besoin d'au moins un ingrédient ou une base"),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    }, async (input) => {
      return new JsonAnswer((await this.recipes.Created(await this.drafts.Draft(input))).Details()).Result();
    });

    server.registerTool("update_recipe", {
      title: "Modifier une recette",
      description:
        "Modifie une recette. Seuls les champs fournis changent. Attention : ingredients, steps, bases et tags remplacent toute la liste existante ; lire d'abord la recette avec get_recipe et renvoyer la liste complète. Les ingrédients et les étapes d'une base se modifient dans la recette de cette base, pas ici. Chaque ingrédient doit être un produit Cooky existant, d'un rayon alimentaire, sinon rien n'est modifié.",
      inputSchema: z.object({
        recipe_id: z.uuid(),
        title: schema.Title().optional(),
        ...schema.Fields(),
        ingredients: schema.Ingredients().optional(),
        steps: schema.Steps().min(1).optional(),
      }).refine(({ ingredients, bases }) => ingredients?.length !== 0 || bases?.length, "Une recette a besoin d'au moins un ingrédient ou une base"),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    }, async ({ recipe_id, ...input }) => {
      return new JsonAnswer((await this.recipes.Updated(recipe_id, await this.drafts.Draft(input))).Details()).Result();
    });
  }
}
