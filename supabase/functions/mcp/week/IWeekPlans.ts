import type { MealInput } from "./MealInput.ts";
import type { MealServings } from "./MealServings.ts";
import type { WeekPlan } from "./WeekPlan.ts";

export interface IWeekPlans {
  Including(date: string): Promise<WeekPlan>;
  SaveDays(meals: MealInput[]): Promise<void>;
  SaveLunch(meal: MealInput): Promise<void>;
  ShoppedCount(days: MealServings[], lunch: MealServings | undefined, boughtBases: string[]): Promise<number>;
}
