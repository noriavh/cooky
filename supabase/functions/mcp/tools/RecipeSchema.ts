import { z } from "zod";

export class RecipeSchema {
  Type() {
    return z.enum(["entree", "plat", "dessert", "boisson", "apero", "soupe", "petit_dejeuner", "gouter"]);
  }

  Fields() {
    return {
      description: z.string().max(5000).nullable().optional(),
      recipe_type: this.Type().optional(),
      difficulty: z.enum(["facile", "moyen", "difficile"]).optional(),
      price_level: z.enum(["1", "2", "3"]).optional().describe("1 = bon marché, 3 = cher"),
      prep_time: z.number().int().min(0).nullable().optional().describe("Minutes de préparation"),
      cook_time: z.number().int().min(0).nullable().optional().describe("Minutes de cuisson"),
      servings: z.number().int().min(1).optional().describe("Nombre de personnes"),
      origin: z.string().nullable().optional().describe("Origine, telle que donnée par list_reference_values"),
      source_url: z.url({ protocol: /^https?$/ }).nullable().optional().describe("Lien vers la recette d'origine"),
      tags: z.array(z.string()).optional().describe("Tags existants ; la liste donnée remplace l'ancienne"),
    };
  }

  Title() {
    return z.string().trim().min(1).max(500);
  }

  Ingredients() {
    return z.array(z.object({
      name: z.string().trim().min(1).max(200),
      quantity: z.number().min(0).nullable().optional(),
      unit: z.string().nullable().optional().describe("Unité, telle que donnée par list_reference_values"),
      product_id: z.uuid().nullable().optional().describe("Produit Cooky lié ; sans lui, le produit du même nom est lié s'il existe"),
    })).max(200);
  }

  Steps() {
    return z.array(z.string().trim().min(1).max(5000)).max(200);
  }
}
