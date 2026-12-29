import { useMemo, useState } from 'react';
import { addDays, addMonths, endOfWeek, format, isValid, parse, startOfWeek } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CalendarCheck, ChevronLeft, ChevronRight, Download, Ellipsis, History, ListChecks } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ActionMenu from '@/components/common/ActionMenu';
import type { MenuAction } from '@/components/common/ActionMenu';
import { Segmented } from '@/components/common/Controls';
import AddCustomSlotPopover from '@/components/journal/AddCustomSlotPopover';
import ExportJournalDialog from '@/components/journal/ExportJournalDialog';
import MealSlotCard from '@/components/journal/MealSlotCard';
import MonthView from '@/components/journal/MonthView';
import PlannedDishPanel from '@/components/journal/PlannedDishPanel';
import WeekView from '@/components/journal/WeekView';
import PageHeader from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useJournalDay } from '@/hooks/useFoodJournal';
import { DEFAULT_SLOTS } from '@/lib/journal';
import { cn } from '@/lib/utils';

type JournalView = 'day' | 'week' | 'month';

const DAY = 'yyyy-MM-dd';

const periodLabel = (view: JournalView, date: Date): string => {
  if (view === 'month') return format(date, 'MMMM yyyy', { locale: fr });
  if (view === 'day') return format(date, 'EEEE d MMMM', { locale: fr });
  const first = startOfWeek(date, { weekStartsOn: 1 });
  return `${format(first, 'd MMM', { locale: fr })} au ${format(endOfWeek(date, { weekStartsOn: 1 }), 'd MMM', { locale: fr })}`;
};

const FoodJournal = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isPlannedOpen, setIsPlannedOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const requestedView = params.get('view');
  const view: JournalView = requestedView === 'week' || requestedView === 'month' ? requestedView : 'day';
  const requestedDate = params.get('date');
  const date = useMemo(() => {
    const parsed = parse(requestedDate ?? '', DAY, new Date());
    return isValid(parsed) ? parsed : new Date();
  }, [requestedDate]);
  const day = format(date, DAY);
  const isToday = day === format(new Date(), DAY);

  const { data: meals = [], isLoading } = useJournalDay(date);
  const customMeals = meals.filter((meal) => meal.slot_type === 'custom');
  const evening = meals.find((meal) => meal.slot_type === 'evening');

  const show = (nextDate: Date, nextView: JournalView) =>
    setParams({ date: format(nextDate, DAY), ...(nextView === 'day' ? {} : { view: nextView }) });

  const move = (direction: 1 | -1) =>
    show(view === 'month' ? addMonths(date, direction) : addDays(date, direction * (view === 'week' ? 7 : 1)), view);

  const actions: MenuAction[] = [
    { icon: History, label: 'Historique', onSelect: () => navigate('/journal/history') },
    { icon: ListChecks, label: 'Produits par score', onSelect: () => navigate('/journal/products') },
    { icon: Download, label: 'Exporter', onSelect: () => setIsExportOpen(true) },
  ];

  return (
    <>
      <PageHeader title="Journal">
        <div className="ml-auto hidden gap-1 md:flex">
          {actions.map(({ icon: Icon, label, onSelect }) => (
            <Button key={label} variant="ghost" className="px-3 text-[14.5px]" onClick={onSelect}>
              <Icon />
              {label}
            </Button>
          ))}
        </div>
        <span className="md:hidden">
          <ActionMenu
            trigger={
              <Button variant="ghost" size="icon" aria-label="Autres actions">
                <Ellipsis className="!size-5" />
              </Button>
            }
            actions={actions}
          />
        </span>
      </PageHeader>

      <div className="flex flex-col gap-3 px-4 pb-6 pt-1 md:px-7 md:pt-4">
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-6">
          <Segmented label="Période" value={view} options={[['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois']]} onChange={(next) => show(date, next)} />
          <div className="-mx-2.5 flex items-center justify-between md:mx-0 md:gap-2">
            <Button variant="ghost" size="icon" aria-label="Précédent" onClick={() => move(-1)}>
              <ChevronLeft className="!size-5" />
            </Button>
            <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
              <PopoverTrigger asChild>
                <button type="button" className={cn('h-11 min-w-[190px] rounded-xl px-2 font-semibold first-letter:uppercase hover:bg-accent', isToday && view === 'day' && 'text-primary')}>
                  {periodLabel(view, date)}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="center">
                <Calendar
                  mode="single"
                  selected={date}
                  defaultMonth={date}
                  locale={fr}
                  onSelect={(chosen) => {
                    if (chosen) show(chosen, view);
                    setIsCalendarOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>
            <Button variant="ghost" size="icon" aria-label="Suivant" onClick={() => move(1)}>
              <ChevronRight className="!size-5" />
            </Button>
          </div>
          {!isToday && (
            <Button variant="ghost" className="hidden md:inline-flex" onClick={() => show(new Date(), view)}>
              Aujourd'hui
            </Button>
          )}
        </div>

        {view === 'week' && <WeekView date={date} onSelectDay={(chosen) => show(chosen, 'day')} />}
        {view === 'month' && <MonthView date={date} onSelectDay={(chosen) => show(chosen, 'day')} />}
        {view === 'day' && !isLoading && (
          <>
            <div className="grid items-start gap-3 md:gap-4 lg:grid-cols-3">
              {DEFAULT_SLOTS.map((slotType) => (
                <MealSlotCard key={`${day}-${slotType}`} date={day} slotType={slotType} meal={meals.find((meal) => meal.slot_type === slotType) ?? null} />
              ))}
              {customMeals.map((meal) => (
                <MealSlotCard key={meal.id} date={day} slotType="custom" slotName={meal.slot_name} meal={meal} />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setIsPlannedOpen(true)}>
                <CalendarCheck />
                Reprendre le plat du jour
              </Button>
              <AddCustomSlotPopover date={day} existingSlotNames={customMeals.map((meal) => meal.slot_name ?? '')} />
            </div>
          </>
        )}
      </div>

      <PlannedDishPanel
        open={isPlannedOpen}
        onClose={() => setIsPlannedOpen(false)}
        date={day}
        presentProductIds={evening?.journal_meal_items.map((item) => item.product_id) ?? []}
      />
      <ExportJournalDialog open={isExportOpen} onOpenChange={setIsExportOpen} />
    </>
  );
};

export default FoodJournal;
