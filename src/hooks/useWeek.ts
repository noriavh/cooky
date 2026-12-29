import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Meal, SlotKey } from '@/domain/Meal';
import { PlanningWeek } from '@/domain/PlanningWeek';
import type { MealRecipe, PlannedDish, WeeklyLunch } from '@/domain/Rows';

export interface SlotMeal extends Meal {
  shopped_at: string | null;
  recipes: MealRecipe | null;
}

export type WeekPlan = Record<SlotKey, SlotMeal>;

const weekKey = (monday: string) => ['week', monday];

const fetchWeek = async (week: PlanningWeek): Promise<WeekPlan> => {
  const days = week.Days();
  const [dishes, lunch] = await Promise.all([
    supabase.from('planned_dishes').select('*, recipes (id, title, image_url)').gte('date', days[0]).lte('date', days[6]),
    supabase.from('weekly_lunches').select('*, recipes (id, title, image_url)').eq('week_start', week.Monday()).maybeSingle(),
  ]);
  if (dishes.error) throw dishes.error;
  if (lunch.error) throw lunch.error;
  const plan: WeekPlan = {};
  for (const dish of dishes.data as unknown as PlannedDish[]) plan[dish.date] = dish;
  if (lunch.data) plan.lunch = { ...(lunch.data as unknown as WeeklyLunch), choice: null };
  return plan;
};

export const useWeek = (week: PlanningWeek) =>
  useQuery({
    queryKey: weekKey(week.Monday()),
    refetchOnWindowFocus: 'always',
    queryFn: () => fetchWeek(week),
  });

interface SlotChange {
  week: PlanningWeek;
  slot: SlotKey;
  meal: (Meal & { recipes: MealRecipe | null }) | null;
}

const saveSlot = async ({ week, slot, meal }: SlotChange): Promise<void> => {
  const isLunch = slot === 'lunch';
  if (!meal) {
    const { error } = isLunch
      ? await supabase.from('weekly_lunches').delete().eq('week_start', week.Monday())
      : await supabase.from('planned_dishes').delete().eq('date', slot);
    if (error) throw error;
    return;
  }
  const { recipe_id, custom_text, choice } = meal;
  const { error } = isLunch
    ? await supabase.from('weekly_lunches').upsert({ week_start: week.Monday(), recipe_id, custom_text, shopped_at: null })
    : await supabase.from('planned_dishes').upsert({ date: slot, recipe_id, custom_text, choice, shopped_at: null });
  if (error) throw error;
};

export const useSaveSlot = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ['week'],
    mutationFn: saveSlot,
    onMutate: async ({ week, slot, meal }) => {
      const key = weekKey(week.Monday());
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<WeekPlan>(key);
      queryClient.setQueryData<WeekPlan>(key, (plan) => {
        const next = { ...plan };
        if (meal) next[slot] = { ...meal, shopped_at: null };
        else delete next[slot];
        return next;
      });
      return { before };
    },
    onError: (_error, { week }, context) => queryClient.setQueryData(weekKey(week.Monday()), context?.before),
    onSettled: (_data, _error, { week }) => {
      if (queryClient.isMutating({ mutationKey: ['week'] }) <= 1) {
        queryClient.invalidateQueries({ queryKey: weekKey(week.Monday()) });
      }
    },
  });
};

export interface WeekServings {
  days: { date: string; servings: number }[];
  lunch: { week_start: string; servings: number } | null;
  excluded: string[];
  bought: string[];
}

export const useShopWeek = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ days, lunch, excluded, bought }: WeekServings): Promise<number> => {
      const { data, error } = await supabase.rpc('shop_week', { p_days: days, p_lunch: lunch, p_excluded: excluded, p_bought: bought });
      if (error) throw error;
      return data;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['week'] });
      queryClient.invalidateQueries({ queryKey: ['shopping'] });
    },
  });
};
