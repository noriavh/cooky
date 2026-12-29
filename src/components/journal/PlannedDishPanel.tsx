import { useMemo } from 'react';
import { parseISO } from 'date-fns';
import { toast } from 'sonner';
import Panel from '@/components/common/Panel';
import { mealWords } from '@/components/week/MealWords';
import { CurrentWeek } from '@/domain/PlanningWeek';
import { useAddJournalItems, useGetOrCreateJournalMeal } from '@/hooks/useFoodJournal';
import { useRecipes } from '@/hooks/useRecipes';
import { useWeek } from '@/hooks/useWeek';
import { showFailure } from '@/lib/failure';
import IngredientChecklist from './IngredientChecklist';
import type { PickedIngredient } from './IngredientChecklist';

interface PlannedDishPanelProps {
  open: boolean;
  onClose: () => void;
  date: string;
  presentProductIds: string[];
}

const PlannedDishPanel = ({ open, onClose, date, presentProductIds }: PlannedDishPanelProps) => {
  const week = useMemo(() => new CurrentWeek(parseISO(date)).Week(), [date]);
  const { data: plan = {} } = useWeek(week);
  const { data: recipes = [] } = useRecipes();
  const getOrCreateMeal = useGetOrCreateJournalMeal();
  const addItems = useAddJournalItems();
  const recipe = recipes.find((other) => other.id === plan[date]?.recipe_id);
  const words = mealWords(plan[date]);

  const add = async (items: PickedIngredient[]) => {
    try {
      const meal = await getOrCreateMeal.mutateAsync({ date, slotType: 'evening' });
      await addItems.mutateAsync({ mealId: meal.id, items });
      toast.success('Plat du jour ajouté au soir');
      onClose();
    } catch (error) {
      showFailure("Le plat du jour n'a pas été ajouté")(error);
    }
  };

  return (
    <Panel open={open} onClose={onClose} title={recipe?.title ?? 'Plat du jour'}>
      {recipe ? (
        <IngredientChecklist recipe={recipe} presentProductIds={presentProductIds} isSaving={getOrCreateMeal.isPending || addItems.isPending} onConfirm={add} />
      ) : (
        <p className="py-6 text-center text-muted-foreground">
          {words ? `« ${words} » est prévu ce jour : pas d'ingrédients à reprendre.` : "Aucun plat n'est prévu ce jour dans la semaine."}
        </p>
      )}
    </Panel>
  );
};

export default PlannedDishPanel;
