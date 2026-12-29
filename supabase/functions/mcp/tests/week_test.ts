import { assertEquals } from "@std/assert";
import { CalendarWeek } from "../week/CalendarWeek.ts";
import { WeekPlan } from "../week/WeekPlan.ts";

Deno.test("une date donne sa semaine, du lundi au dimanche", () => {
  for (const date of ["2026-12-28", "2026-12-31", "2027-01-03"]) assertEquals(new CalendarWeek(date).Monday(), "2026-12-28");
  assertEquals(new CalendarWeek("2026-12-31").Days().at(-1), "2027-01-03");
  assertEquals(new CalendarWeek("2026-03-29").Monday(), "2026-03-23");
});

Deno.test("une semaine décrit chaque case", () => {
  const pizza = {
    id: "z",
    title: "Pizza",
    recipe_bases: [{ base: { id: "p", title: "Pâte", ready_product: { name: "Pâte à pizza" } } }, { base: { id: "s", title: "Sauce", ready_product: null } }],
  };
  const plan = new WeekPlan(new CalendarWeek("2026-12-28"), [
    { date: "2026-12-28", choice: null, custom_text: null, shopped_at: "2026-12-27", recipes: { id: "r", title: "Dahl", recipe_bases: [] } },
    { date: "2026-12-29", choice: "amis", custom_text: null, shopped_at: null, recipes: null },
    { date: "2026-12-30", choice: null, custom_text: null, shopped_at: null, recipes: pizza },
  ], [{ custom_text: "Soupe", shopped_at: null, recipes: null }]).Serialize();
  const days = plan.days as { weekday: string; dish: unknown }[];
  assertEquals(plan.lunch_for_the_whole_week, { text: "Soupe" });
  assertEquals(days[0], { date: "2026-12-28", weekday: "lundi", dish: { recipe_id: "r", title: "Dahl", in_shopping_list: true } } as unknown);
  assertEquals(days[1].dish, { quick_choice: "amis" });
  assertEquals((days[2].dish as { ready_made_bases: unknown }).ready_made_bases, [{ recipe_id: "p", title: "Pâte", ready_product: "Pâte à pizza" }]);
  assertEquals(days[6].dish, null);
});
