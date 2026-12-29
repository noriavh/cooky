import type { SupabaseClient } from "@supabase/supabase-js";
import { DatabaseFailure } from "../shared/DatabaseFailure.ts";
import { QueryRows } from "../shared/QueryRows.ts";
import { CalendarWeek } from "./CalendarWeek.ts";
import type { IWeekPlans } from "./IWeekPlans.ts";
import type { MealInput } from "./MealInput.ts";
import type { MealRow } from "./MealRow.ts";
import type { MealServings } from "./MealServings.ts";
import { WeekPlan } from "./WeekPlan.ts";

export class WeekPlans implements IWeekPlans {
  private readonly columns =
    "*, recipes (id, title, recipe_bases!recipe_bases_recipe_id_fkey (base:recipes!recipe_bases_base_id_fkey (id, title, ready_product:shopping_products!recipes_ready_product_id_fkey (name))))";

  constructor(private readonly client: SupabaseClient) {}

  async Including(date: string): Promise<WeekPlan> {
    const week = new CalendarWeek(date);
    const [dishes, lunches] = await Promise.all([
      new QueryRows<MealRow>(
        "Lecture de la semaine",
        this.client.from("planned_dishes").select(this.columns).in("date", week.Days()),
      ).All(),
      new QueryRows<MealRow>(
        "Lecture du midi de la semaine",
        this.client.from("weekly_lunches").select(this.columns).eq("week_start", week.Monday()),
      ).All(),
    ]);
    return new WeekPlan(week, dishes, lunches);
  }

  async SaveDays(meals: MealInput[]): Promise<void> {
    const kept = meals.filter((meal) => !meal.empty);
    const emptied = meals.filter((meal) => meal.empty).map((meal) => meal.date);
    const dishes = kept.map((meal) => ({ date: meal.date, choice: meal.quick_choice ?? null, ...this.Dish(meal) }));
    if (dishes.length > 0) await this.Write(this.client.from("planned_dishes").upsert(dishes).select());
    if (emptied.length > 0) await this.Write(this.client.from("planned_dishes").delete().in("date", emptied).select());
  }

  async SaveLunch(meal: MealInput): Promise<void> {
    const monday = new CalendarWeek(meal.date).Monday();
    const lunches = this.client.from("weekly_lunches");
    await this.Write(
      meal.empty ? lunches.delete().eq("week_start", monday).select() : lunches.upsert({ week_start: monday, ...this.Dish(meal) }).select(),
    );
  }

  async ShoppedCount(days: MealServings[], lunch: MealServings | undefined, boughtBases: string[]): Promise<number> {
    const { data, error } = await this.client.rpc("shop_week", {
      p_days: days,
      p_lunch: lunch ? { week_start: new CalendarWeek(lunch.date).Monday(), servings: lunch.servings } : null,
      p_bought: boughtBases,
    });
    if (error) throw new DatabaseFailure("Ajout de la semaine aux courses", error.code, error.message);
    return data;
  }

  private Dish(meal: MealInput): Record<string, unknown> {
    return { recipe_id: meal.recipe_id ?? null, custom_text: meal.text ?? null, shopped_at: null };
  }

  private async Write(query: ConstructorParameters<typeof QueryRows>[1]): Promise<void> {
    await new QueryRows("Modification de la semaine", query).All();
  }
}
