import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { IWeekPlans } from "../week/IWeekPlans.ts";
import type { MealInput } from "../week/MealInput.ts";
import type { IToolset } from "./IToolset.ts";
import { JsonAnswer } from "./JsonAnswer.ts";

export class WeekTools implements IToolset {
  constructor(private readonly plans: IWeekPlans) {}

  Register(server: McpServer): void {
    server.registerTool("get_week", {
      title: "Lire la semaine",
      description:
        "Donne la semaine, du lundi au dimanche : un seul plat par jour, et un seul plat de midi pour toute la semaine. Un jour contient une recette, un choix rapide (parents, amis, boulot, sortir) ou un texte libre. ready_made_bases donne les bases d'une recette qui existent aussi toutes faites.",
      inputSchema: z.object({ date: z.iso.date().optional().describe("Un jour de la semaine voulue ; aujourd'hui par défaut") }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, ({ date }) => this.Answer(date ?? this.Today()));

    server.registerTool("plan_meals", {
      title: "Remplir la semaine",
      description:
        "Choisit le plat d'un ou plusieurs jours, ou le midi de la semaine. Le plat donné remplace celui qui était prévu : lire d'abord la semaine avec get_week et ne pas remplacer un choix sans l'accord de l'utilisateur. Donner pour chacun une seule valeur parmi recipe_id, quick_choice, text et empty.",
      inputSchema: z.object({
        days: z.array(this.Meal({ quick_choice: z.enum(["parents", "amis", "boulot", "sortir"]).optional() })).max(31).default([]),
        week_lunch: this.Meal({}).optional().describe("Le midi, commun à toute la semaine de cette date"),
      }).refine(({ days, week_lunch }) => days.length > 0 || week_lunch, "Aucun plat à prévoir")
        .refine(({ days }) => new Set(days.map((meal) => meal.date)).size === days.length, "Un seul plat par jour"),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    }, async ({ days, week_lunch }) => {
      if (days.length > 0) await this.plans.SaveDays(days as MealInput[]);
      if (week_lunch) await this.plans.SaveLunch(week_lunch as MealInput);
      return this.Answer(days[0]?.date ?? week_lunch!.date);
    });

    server.registerTool("add_week_to_shopping_list", {
      title: "Ajouter la semaine aux courses",
      description:
        "Ajoute à la liste de courses les ingrédients des recettes prévues aux dates données, pour le nombre de personnes voulu. Une recette déjà ajoutée ne l'est pas deux fois. Les produits toujours à la maison (always_at_home) sont laissés de côté : le dire à l'utilisateur, et ajouter avec add_shopping_items ceux qui lui manquent. Demander d'abord à l'utilisateur quels jours et combien de personnes et, pour chaque base donnée dans ready_made_bases par get_week, s'il la fait ou s'il l'achète.",
      inputSchema: z.object({
        days: z.array(this.Servings(4)).max(31).default([]),
        week_lunch: this.Servings(10).optional().describe("Le midi de la semaine de cette date"),
        bought_bases: z.array(z.uuid()).max(50).default([]).describe(
          "recipe_id des bases achetées toutes faites : leur produit est ajouté à la place de leurs ingrédients",
        ),
      }).refine(({ days, week_lunch }) => days.length > 0 || week_lunch, "Aucun jour donné"),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    }, async ({ days, week_lunch, bought_bases }) =>
      new JsonAnswer({ added_products: await this.plans.ShoppedCount(days, week_lunch, bought_bases) }).Result());
  }

  private Meal<Shape extends z.ZodRawShape>(choices: Shape) {
    return z.object({
      date: z.iso.date(),
      recipe_id: z.uuid().optional(),
      text: z.string().trim().min(1).max(60).optional(),
      empty: z.literal(true).optional().describe("Vide la case"),
      ...choices,
    }).refine(
      (meal) => Object.entries(meal).filter(([field, value]) => field !== "date" && value !== undefined).length === 1,
      "Donner une seule valeur parmi recipe_id, quick_choice, text et empty",
    );
  }

  private Servings(usual: number) {
    return z.object({ date: z.iso.date(), servings: z.number().int().min(1).max(50).default(usual) });
  }

  private Today(): string {
    return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Brussels" });
  }

  private async Answer(date: string) {
    return new JsonAnswer((await this.plans.Including(date)).Serialize()).Result();
  }
}
