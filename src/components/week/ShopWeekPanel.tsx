import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Minus, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Panel from '@/components/common/Panel';
import BaseChoices from '@/components/shopping/BaseChoices';
import NeededProductList from '@/components/shopping/NeededProductList';
import { Button } from '@/components/ui/button';
import type { SlotKey } from '@/domain/Meal';
import type { PlanningWeek } from '@/domain/PlanningWeek';
import { NeededBases } from '@/domain/NeededBases';
import type { ServedRecipe } from '@/domain/NeededBases';
import { NeededIngredients } from '@/domain/NeededIngredients';
import { ShoppingPick } from '@/domain/ShoppingPick';
import { SlotLabel } from '@/domain/SlotLabel';
import { useBoughtBases } from '@/hooks/useBoughtBases';
import { useRecipes } from '@/hooks/useRecipes';
import { useAisles } from '@/hooks/useReferences';
import { useShopWeek } from '@/hooks/useWeek';
import type { WeekPlan } from '@/hooks/useWeek';
import { showFailure } from '@/lib/failure';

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
  const [choices, setChoices] = useState<Record<string, boolean>>({});
  const [bought, chooseBase] = useBoughtBases();
  const [isChoosing, setIsChoosing] = useState(false);
  const of = (slot: SlotKey) => servings[slot] ?? (slot === 'lunch' ? 10 : 4);
  const change = (slot: SlotKey, by: number) => setServings({ ...servings, [slot]: Math.max(1, of(slot) + by) });
  const words = Object.values(plan).filter((meal) => meal.custom_text).map((meal) => meal.custom_text);

  const served: ServedRecipe[] = slots.flatMap((slot) => {
    const recipe = recipes?.find((candidate) => candidate.id === plan[slot]?.recipe_id);
    return recipe ? [{ recipe, factor: of(slot) / (recipe.servings || 4) }] : [];
  });
  const bases = new NeededBases(served, bought);
  const needed = new NeededIngredients(bases.Lines(), aisles).Aisles();
  const pick = new ShoppingPick(needed, choices);
  const pickedCount = pick.Count();

  useEffect(() => {
    if (!open) return;
    setServings({});
    setChoices({});
    setIsChoosing(false);
  }, [open]);

  const add = () =>
    shopWeek.mutate(
      {
        days: slots.filter((slot) => slot !== 'lunch').map((date) => ({ date, servings: of(date) })),
        lunch: slots.includes('lunch') ? { week_start: week.Monday(), servings: of('lunch') } : null,
        excluded: pick.Excluded(),
        bought: bases.Choices().filter((base) => base.isBought).map((base) => base.id),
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
        <NeededProductList aisles={needed} pick={pick} onPick={(id, isPicked) => setChoices({ ...choices, [id]: isPicked })}>
          <BaseChoices title="Tes bases de la semaine" bases={bases.Choices()} onChoose={chooseBase} />
        </NeededProductList>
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
