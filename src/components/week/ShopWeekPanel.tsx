import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Panel from '@/components/common/Panel';
import { Button } from '@/components/ui/button';
import type { SlotKey } from '@/domain/Meal';
import type { PlanningWeek } from '@/domain/PlanningWeek';
import { SlotLabel } from '@/domain/SlotLabel';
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
  const [servings, setServings] = useState<Record<SlotKey, number>>({});
  const of = (slot: SlotKey) => servings[slot] ?? (slot === 'lunch' ? 10 : 4);
  const change = (slot: SlotKey, by: number) => setServings({ ...servings, [slot]: Math.max(1, of(slot) + by) });
  const words = Object.values(plan).filter((meal) => meal.custom_text).map((meal) => meal.custom_text);

  const add = () =>
    shopWeek.mutate(
      {
        days: slots.filter((slot) => slot !== 'lunch').map((date) => ({ date, servings: of(date) })),
        lunch: slots.includes('lunch') ? { week_start: week.Monday(), servings: of('lunch') } : null,
      },
      {
        onSuccess: (count) => {
          toast.success(`${count} ingrédient${count > 1 ? 's' : ''} dans les courses`, { action: { label: 'Voir', onClick: () => navigate('/shopping') } });
          setServings({});
          onClose();
        },
        onError: showFailure("Les ingrédients n'ont pas été ajoutés"),
      },
    );

  const button = 'grid h-11 w-9 place-items-center rounded-xl text-primary hover:bg-accent';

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
      <Button size="lg" className="mt-3.5 flex-none" disabled={slots.length === 0 || shopWeek.isPending} onClick={add}>
        Ajouter les ingrédients
      </Button>
    </Panel>
  );
};

export default ShopWeekPanel;
