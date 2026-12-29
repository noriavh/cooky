import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import Panel from '@/components/common/Panel';
import PageHeader from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import MealPicker from '@/components/week/MealPicker';
import type { ChosenMeal } from '@/components/week/MealPicker';
import ShopWeekPanel from '@/components/week/ShopWeekPanel';
import { DayTile, LunchBand, ShopTile } from '@/components/week/WeekTiles';
import { WeekSlots } from '@/domain/Meal';
import type { SlotKey } from '@/domain/Meal';
import { CurrentWeek, PlanningWeek } from '@/domain/PlanningWeek';
import { SlotLabel } from '@/domain/SlotLabel';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSaveSlot, useWeek } from '@/hooks/useWeek';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';

const Week = () => {
  const isMobile = useIsMobile();
  const current = useMemo(() => new CurrentWeek(new Date()), []);
  const [params, setParams] = useSearchParams();
  const requested = params.get('semaine');
  const week = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? new CurrentWeek(new Date(`${requested}T12:00:00`)).Week() : current.Week();
  const { data: plan = {}, isLoading, isError } = useWeek(week);
  const saveSlot = useSaveSlot();
  const [chosenSlot, setChosenSlot] = useState<SlotKey | null>(null);
  const [isShopping, setIsShopping] = useState(false);

  const days = week.Days();
  const slots = new WeekSlots(days, Object.keys(plan));
  const isCurrentWeek = week.Monday() === current.Week().Monday();
  const usualSlot = slots.FirstEmpty() ?? (isCurrentWeek ? current.Today() : days[0]);
  const activeSlot = chosenSlot ?? (isMobile ? null : usualSlot);
  const toShop = slots.Keys().filter((slot) => plan[slot]?.recipe_id && !plan[slot].shopped_at);

  const go = (next: PlanningWeek) => {
    setChosenSlot(null);
    setParams(next.Monday() === current.Week().Monday() ? {} : { semaine: next.Monday() }, { replace: true });
  };

  const pick = (meal: ChosenMeal | null) => {
    if (!activeSlot) return;
    const wasEmpty = !plan[activeSlot];
    saveSlot.mutate({ week, slot: activeSlot, meal }, { onError: showFailure("La semaine n'a pas été enregistrée") });
    if (!meal) return setChosenSlot(activeSlot);
    const next = wasEmpty ? slots.EmptyAfter(activeSlot) : undefined;
    setChosenSlot(next ?? (isMobile ? null : activeSlot));
  };

  const navigation = (
    <div className="flex flex-none items-center justify-between px-1.5 md:ml-auto md:gap-3 md:px-0">
      <Button variant="ghost" size="icon" aria-label="Semaine précédente" onClick={() => go(week.Moved(-1))}>
        <ChevronLeft className="!size-5" />
      </Button>
      <button type="button" aria-live="polite" onClick={() => go(current.Week())} disabled={isCurrentWeek} className="h-11 min-w-[150px] font-semibold" title={isCurrentWeek ? undefined : 'Revenir à cette semaine'}>
        {week.Label()}
      </button>
      <Button variant="ghost" size="icon" aria-label="Semaine suivante" onClick={() => go(week.Moved(1))}>
        <ChevronRight className="!size-5" />
      </Button>
    </div>
  );

  const picker = activeSlot && <MealPicker slot={activeSlot} days={days} plan={plan} onMove={setChosenSlot} onPick={pick} />;

  return (
    <>
      <div className="flex flex-col max-md:h-[calc(100dvh-var(--nav-height)-env(safe-area-inset-bottom))] max-md:min-h-[540px]">
        <PageHeader title="Semaine">
          <div className="ml-auto hidden md:block">{navigation}</div>
        </PageHeader>
        <div className="md:hidden">{navigation}</div>
        <div className="flex min-h-0 flex-1 items-start gap-7 px-4 md:px-7 md:pt-3.5">
          <div className={cn('flex h-full min-w-0 flex-1 flex-col gap-3.5 pb-3 md:h-auto md:gap-[18px]', isLoading && 'pointer-events-none opacity-60')}>
            <LunchBand meal={plan.lunch} isActive={activeSlot === 'lunch'} onOpen={() => setChosenSlot('lunch')} />
            <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-4 gap-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] md:grid-rows-none md:gap-3.5 md:[grid-auto-rows:208px]">
              {days.map((day) => (
                <div key={day} className="min-h-0">
                  <DayTile slot={day} meal={plan[day]} isActive={activeSlot === day} isToday={day === current.Today()} onOpen={() => setChosenSlot(day)} />
                </div>
              ))}
              <div className="min-h-0">
                <ShopTile count={toShop.length} onOpen={() => setIsShopping(true)} />
              </div>
            </div>
            {isError && <p className="text-sm text-destructive">La semaine n'a pas pu être chargée.</p>}
          </div>
          <section aria-label="Choisir un plat" className="hidden h-[630px] max-h-[calc(100dvh-110px)] w-[clamp(320px,34vw,440px)] flex-none flex-col overflow-hidden rounded-[20px] bg-card px-5 pt-[18px] md:flex">
            <h2 className="mb-2 text-[22px]">{activeSlot && new SlotLabel(activeSlot).Long()}</h2>
            {!isMobile && picker}
          </section>
        </div>
      </div>
      <Panel open={isMobile && !!chosenSlot} onClose={() => setChosenSlot(null)} title={chosenSlot ? new SlotLabel(chosenSlot).Long() : ''} tall className="bg-background">
        {isMobile && picker}
      </Panel>
      <ShopWeekPanel open={isShopping} onClose={() => setIsShopping(false)} week={week} plan={plan} slots={toShop} />
    </>
  );
};

export default Week;
