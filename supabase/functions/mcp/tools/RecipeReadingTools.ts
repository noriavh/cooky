import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { IRecipes } from "../recipes/IRecipes.ts";
import type { IToolset } from "./IToolset.ts";
import { JsonAnswer } from "./JsonAnswer.ts";
import { RecipeSchema } from "./RecipeSchema.ts";

export class RecipeReadingTools implements IToolset {
  constructor(private readonly recipes: IRecipes) {}

  Register(server: McpServer): void {
    server.registerTool("search_recipes", {
      title: "Chercher des recettes",
      description:
        "Cherche dans les recettes du foyer. La recherche porte sur le titre et les ingrédients, y compris ceux des bases, sans tenir compte des accents.",
      inputSchema: z.object({
        query: z.string().default("").describe("Un mot du titre ou un ingrédient ; vide pour tout lister"),
        recipe_type: new RecipeSchema().Type().optional(),
        limit: z.number().int().min(1).max(200).default(50),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, async ({ query, recipe_type, limit }) => {
      const found = (await this.recipes.All()).filter((recipe) => recipe.Matches(query, recipe_type));
      return new JsonAnswer({ total: found.length, recipes: found.slice(0, limit).map((recipe) => recipe.Summary()) }).Result();
    });

    server.registerTool("get_recipe", {
      title: "Lire une recette",
      description: "Donne le contenu complet d'une recette : informations, bases, ingrédients, étapes, tags et photo. Une recette peut en contenir d'autres, ses bases, à préparer avant elle et dans l'ordre donné : leurs ingrédients et leurs étapes sont dans bases, pour la quantité que donne la base (yield_quantity, sinon base_servings) ; quantity dit ce qu'il en faut. Une étape de la forme {title} est un titre.",
      inputSchema: z.object({ recipe_id: z.uuid() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, async ({ recipe_id }) => new JsonAnswer((await this.recipes.WithId(recipe_id)).Details()).Result());
  }
}
