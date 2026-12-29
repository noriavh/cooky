import { z } from "zod";

export class RecipeSchema {
  Type() {
    return z.enum(["entree", "plat", "dessert", "boisson", "apero", "soupe", "petit_dejeuner", "gouter", "base"]).describe(
      "base = préparation qui sert à d'autres recettes (pâte, sauce, pesto) ; elle ne se prévoit pas dans la semaine",
    );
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
      yield_quantity: z.number().positive().nullable().optional().describe("Pour une base : la quantité qu'elle donne, par exemple 4"),
      yield_unit: z.string().trim().min(1).max(40).nullable().optional().describe("Pour une base : ce qu'elle donne, au pluriel, par exemple pâtons"),
      ready_product: this.Ingredient().nullable().optional().describe(
        "Pour une base : le produit Cooky tout fait qui la remplace, et la quantité à acheter pour ce que donne la base ; null pour ne plus en lier",
      ),
      bases: z.array(z.object({
        recipe_id: z.uuid().describe("La recette qui sert de base"),
        quantity: z.number().positive().describe("Ce qu'il en faut, dans l'unité que donne la base, ou en portions si elle n'en a pas"),
      })).max(20).optional().describe("Recettes contenues dans celle-ci, dans l'ordre de préparation ; la liste donnée remplace l'ancienne"),
      origin: z.string().nullable().optional().describe("Origine, telle que donnée par list_reference_values"),
      source_url: z.url({ protocol: /^https?$/ }).nullable().optional().describe("Lien vers la recette d'origine"),
      tags: z.array(z.string()).optional().describe("Tags existants ; la liste donnée remplace l'ancienne"),
    };
  }

  Title() {
    return z.string().trim().min(1).max(500);
  }

  Ingredients() {
    return z.array(this.Ingredient()).max(200);
  }

  Steps() {
    const title = z.object({ title: z.string().trim().min(1).max(120) }).describe("Titre qui sépare les étapes, par exemple La veille");
    return z.array(z.union([z.string().trim().min(1).max(5000), title])).max(200);
  }

  private Ingredient() {
    return z.object({
      name: z.string().trim().min(1).max(200),
      quantity: z.number().min(0).nullable().optional(),
      unit: z.string().nullable().optional().describe("Unité, telle que donnée par list_reference_values"),
      product_id: z.uuid().nullable().optional().describe("Produit Cooky ; sans lui, le nom doit être celui d'un produit existant"),
    });
  }
}
