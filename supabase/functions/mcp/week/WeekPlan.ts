import type { CalendarWeek } from "./CalendarWeek.ts";
import type { MealRow } from "./MealRow.ts";
import type { PlannedRecipeRow } from "./PlannedRecipeRow.ts";

export class WeekPlan {
  constructor(
    private readonly week: CalendarWeek,
    private readonly dishes: MealRow[],
    private readonly lunches: MealRow[],
  ) {}

  Serialize(): Record<string, unknown> {
    return {
      week_start: this.week.Monday(),
      lunch_for_the_whole_week: this.Meal(this.lunches[0]),
      days: this.week.Days().map((date) => ({
        date,
        weekday: new Date(`${date}T00:00:00Z`).toLocaleDateString("fr-BE", { weekday: "long", timeZone: "UTC" }),
        dish: this.Meal(this.dishes.find((dish) => dish.date === date)),
      })),
    };
  }

  private Meal(row: MealRow | undefined): Record<string, unknown> | null {
    if (!row) return null;
    if (!row.recipes) return row.choice ? { quick_choice: row.choice } : { text: row.custom_text };
    const bases = this.ReadyMadeBases(row.recipes);
    return {
      recipe_id: row.recipes.id,
      title: row.recipes.title,
      in_shopping_list: row.shopped_at !== null,
      ...(bases.length > 0 && { ready_made_bases: bases }),
    };
  }

  private ReadyMadeBases(recipe: PlannedRecipeRow): Record<string, unknown>[] {
    return recipe.recipe_bases.flatMap(({ base }) =>
      base.ready_product ? [{ recipe_id: base.id, title: base.title, ready_product: base.ready_product.name }] : []
    );
  }
}
