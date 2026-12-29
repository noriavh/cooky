import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Minus, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Panel from '@/components/common/Panel';
import { Button } from '@/components/ui/button';
import type { SlotKey } from '@/domain/Meal';
import type { PlanningWeek } from '@/domain/PlanningWeek';
import { WeekIngredients } from '@/domain/WeekIngredients';
import type { ServedRecipe } from '@/domain/WeekIngredients';
import { SlotLabel } from '@/domain/SlotLabel';
import { useRecipes } from '@/hooks/useRecipes';
import { useAisles } from '@/hooks/useReferences';
import { useShopWeek } from '@/hooks/useWeek';
import type { WeekPlan } from '@/hooks/useWeek';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';

interface ShopWeekPanelProps {
  open: boolean;
  onClose: () => void;
  week: PlanningWeek;
  plan: WeekPlan;
  slots: SlotKey[];
}

const ShopWeekPanel = ({ open, onClose, week, plan, slots }: ShopWeekPanelProps) => {
  const navigate = useNavigate();
  const shopWeek = useShopWeek();
  const { data: recipes, isError } = useRecipes();
  const { data: aisles = [] } = useAisles();
  const [servings, setServings] = useState<Record<SlotKey, number>>({});
  const [excluded, setExcluded] = useState<string[]>([]);
  const [isChoosing, setIsChoosing] = useState(false);
  const of = (slot: SlotKey) => servings[slot] ?? (slot === 'lunch' ? 10 : 4);
  const change = (slot: SlotKey, by: number) => setServings({ ...servings, [slot]: Math.max(1, of(slot) + by) });
  const words = Object.values(plan).filter((meal) => meal.custom_text).map((meal) => meal.custom_text);

  const served: ServedRecipe[] = slots.flatMap((slot) => {
    const recipe = recipes?.find((candidate) => candidate.id === plan[slot]?.recipe_id);
    return recipe ? [{ recipe, servings: of(slot) }] : [];
  });
  const needed = new WeekIngredients(served, aisles).Aisles();
  const pickedCount = needed.flatMap((aisle) => aisle.products).filter((product) => !excluded.includes(product.id)).length;
  const toggle = (id: string) => setExcluded(excluded.includes(id) ? excluded.filter((other) => other !== id) : [...excluded, id]);

  useEffect(() => {
    if (!open) return;
    setServings({});
    setExcluded([]);
    setIsChoosing(false);
  }, [open]);

  const add = () =>
    shopWeek.mutate(
      {
        days: slots.filter((slot) => slot !== 'lunch').map((date) => ({ date, servings: of(date) })),
        lunch: slots.includes('lunch') ? { week_start: week.Monday(), servings: of('lunch') } : null,
        excluded,
      },
      {
        onSuccess: () => {
          toast.success(`${pickedCount} ingrédient${pickedCount > 1 ? 's' : ''} dans les courses`, { action: { label: 'Voir', onClick: () => navigate('/shopping') } });
          onClose();
        },
        onError: showFailure("Les ingrédients n'ont pas été ajoutés"),
      },
    );

  const button = 'grid h-11 w-9 place-items-center rounded-xl text-primary hover:bg-accent';

  if (isChoosing) {
    return (
      <Panel open={open} onClose={onClose} title="Qu'est-ce qu'il te faut ?">
        <p className="flex-none text-sm text-muted-foreground">Décoche ce que tu as déjà à la maison.</p>
        <div className="min-h-0 overflow-y-auto">
          {needed.map((aisle) => (
            <section key={aisle.id} className="mt-3">
              <h3 className="pb-1 text-[13px] font-semibold text-primary">{aisle.name}</h3>
              {aisle.products.map((product) => {
                const isPicked = !excluded.includes(product.id);
                return (
                  <label key={product.id} className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-line">
                    <input type="checkbox" className="round-check" checked={isPicked} onChange={() => toggle(product.id)} />
                    <span className={cn('min-w-0 flex-1 truncate font-medium', !isPicked && 'text-muted-foreground line-through')}>{product.name}</span>
                    <span className="flex-none text-sm text-muted-foreground">{product.amount}</span>
                  </label>
                );
              })}
            </section>
          ))}
        </div>
        <div className="mt-3.5 flex flex-none gap-2">
          <Button variant="secondary" size="lg" aria-label="Revenir au nombre de personnes" className="px-4" onClick={() => setIsChoosing(false)}>
            <ArrowLeft />
          </Button>
          <Button size="lg" className="flex-1" disabled={pickedCount === 0 || shopWeek.isPending} onClick={add}>
            Ajouter {pickedCount > 0 && `${pickedCount} ingrédient${pickedCount > 1 ? 's' : ''}`}
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <Panel open={open} onClose={onClose} title="Ajouter aux courses">
      <div className="min-h-0 overflow-y-auto">
        {slots.map((slot) => (
          <div key={slot} className="flex min-h-[54px] items-center gap-1.5 border-t border-line">
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[12.5px] text-muted-foreground">{new SlotLabel(slot).Long()}</span>
              <span className="line-clamp-1 text-[14.5px] font-semibold">{plan[slot]?.recipes?.title}</span>
            </span>
            <button type="button" aria-label="Une portion de moins" className={button} onClick={() => change(slot, -1)}>
              <Minus className="h-[17px] w-[17px]" />
            </button>
            <span className="min-w-[52px] text-center text-sm font-semibold">{of(slot)} pers.</span>
            <button type="button" aria-label="Une portion de plus" className={button} onClick={() => change(slot, 1)}>
              <Plus className="h-[17px] w-[17px]" />
            </button>
          </div>
        ))}
        {words.length > 0 && <p className="mt-2 text-[13.5px] text-muted-foreground">Sans ingrédients, donc pas ajoutés : {words.join(', ')}.</p>}
      </div>
      {isError && <p role="alert" className="mt-2 text-sm font-medium text-destructive">Les recettes n'ont pas pu être chargées.</p>}
      <Button size="lg" className="mt-3.5 flex-none" disabled={served.length < slots.length || needed.length === 0} onClick={() => setIsChoosing(true)}>
        {!recipes && !isError && <Loader2 className="animate-spin" />}
        Choisir les ingrédients
      </Button>
    </Panel>
  );
};

export default ShopWeekPanel;
