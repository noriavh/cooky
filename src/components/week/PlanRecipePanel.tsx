import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Sun } from 'lucide-react';
import { toast } from 'sonner';
import Panel from '@/components/common/Panel';
import { Button } from '@/components/ui/button';
import type { SlotKey } from '@/domain/Meal';
import { CurrentWeek, PlanningWeek } from '@/domain/PlanningWeek';
import type { Recipe } from '@/domain/Rows';
import { SlotLabel } from '@/domain/SlotLabel';
import { useSaveSlot, useWeek } from '@/hooks/useWeek';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';
import { mealWords } from './MealWords';

const PlanRecipePanel = ({ recipe, open, onClose }: { recipe: Recipe; open: boolean; onClose: () => void }) => {
  const current = useMemo(() => new CurrentWeek(new Date()), []);
  const [week, setWeek] = useState<PlanningWeek>(() => current.Week());
  const { data: plan = {}, isLoading } = useWeek(week);
  const saveSlot = useSaveSlot();

  const choose = (slot: SlotKey) => {
    const { id, title, image_url } = recipe;
    saveSlot.mutate(
      { week, slot, meal: { recipe_id: id, choice: null, custom_text: null, recipes: { id, title, image_url } } },
      { onError: showFailure("La recette n'a pas été planifiée") },
    );
    toast.success(slot === 'lunch' ? 'Prévu pour les midis de la semaine' : `Prévu pour ${new SlotLabel(slot).Long().toLowerCase()}`);
    onClose();
  };

  return (
    <Panel open={open} onClose={onClose} title="Planifier">
      <div className="-mx-2 flex items-center justify-between">
        <Button variant="ghost" size="icon" aria-label="Semaine précédente" onClick={() => setWeek(week.Moved(-1))}>
          <ChevronLeft className="!size-5" />
        </Button>
        <span aria-live="polite" className="font-semibold">{week.Label()}</span>
        <Button variant="ghost" size="icon" aria-label="Semaine suivante" onClick={() => setWeek(week.Moved(1))}>
          <ChevronRight className="!size-5" />
        </Button>
      </div>
      <div className="min-h-0 overflow-y-auto">
        {['lunch', ...week.Days()].map((slot) => {
          const words = mealWords(plan[slot]);
          const isLunch = slot === 'lunch';
          return (
            <button
              key={slot}
              type="button"
              disabled={isLoading}
              onClick={() => choose(slot)}
              className={cn(
                'flex min-h-[48px] w-full items-center gap-3 px-3 text-left',
                isLunch ? 'mb-1.5 rounded-full bg-honey text-honey-ink' : 'border-t border-line hover:bg-accent',
              )}
            >
              <span className={cn('flex w-[118px] flex-none items-center gap-1.5 font-semibold', slot === current.Today() && 'text-primary')}>
                {isLunch && <Sun className="h-4 w-4" />}
                {isLunch ? 'Tous les midis' : new SlotLabel(slot).Long()}
              </span>
              <span className={cn('min-w-0 flex-1 truncate text-sm', words ? (isLunch ? '' : 'text-muted-foreground') : isLunch ? 'font-semibold' : 'font-semibold text-primary')}>
                {words ? `Remplace « ${words} »` : 'Libre'}
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
};

export default PlanRecipePanel;
