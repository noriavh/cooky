import { Link } from 'react-router-dom';
import { Check, Plus, ShoppingCart, Sun } from 'lucide-react';
import RecipePhotoFrame from '@/components/recipes/RecipePhotoFrame';
import { SlotLabel } from '@/domain/SlotLabel';
import type { SlotMeal } from '@/hooks/useWeek';
import { cn } from '@/lib/utils';
import { QUICK_CHOICES, mealWords } from './MealWords';

interface TileProps {
  slot: string;
  meal: SlotMeal | undefined;
  isActive: boolean;
  onOpen: () => void;
}

const RING = 'md:ring-[3px] md:ring-primary md:ring-offset-[3px] md:ring-offset-background';

export const DayTile = ({ slot, meal, isActive, isToday, onOpen }: TileProps & { isToday: boolean }) => {
  const words = mealWords(meal);
  const quick = QUICK_CHOICES.find((choice) => choice.key === meal?.choice);
  const photo = meal?.recipes?.image_url;
  const label = new SlotLabel(slot).Long();
  const Icon = quick?.icon;
  return (
    <button
      type="button"
      aria-label={`${label} : ${words || 'à choisir'}`}
      onClick={onOpen}
      className={cn(
        'relative block h-full w-full overflow-hidden rounded-[15px] text-left md:rounded-[18px]',
        !meal && 'border-[1.5px] border-dashed [border-color:hsl(var(--dashed))] hover:bg-accent',
        meal && (photo ? 'bg-deep' : quick?.background ?? 'bg-slot-autre'),
        isActive && RING,
      )}
    >
      {photo && (
        <>
          <RecipePhotoFrame src={photo} className="absolute inset-0 h-full w-full" />
          <span className="absolute inset-0 bg-gradient-to-b from-transparent from-35% to-[rgba(13,28,19,.82)]" />
        </>
      )}
      {meal && (
        <span
          className={cn(
            'absolute inset-x-2.5 bottom-2 line-clamp-2 md:inset-x-3.5 md:bottom-3',
            meal.recipes
              ? cn('text-[15.5px] font-semibold leading-tight md:text-[17px]', photo && 'text-white')
              : 'font-display text-[23px] font-bold leading-[1.1] tracking-tight text-deep md:text-[26px]',
          )}
        >
          {words}
        </span>
      )}
      {Icon && <Icon className="absolute right-[9px] top-2 h-6 w-6 text-deep md:right-3 md:top-3 md:h-7 md:w-7" strokeWidth={1.9} />}
      {!meal && (
        <span className="absolute inset-0 flex items-center justify-center gap-[7px] pt-[18px] text-sm font-semibold text-primary md:text-[15px]">
          <Plus className="h-[18px] w-[18px] md:h-5 md:w-5" />
          Choisir
        </span>
      )}
      <span
        className={cn(
          'absolute left-[7px] top-[7px] flex h-[23px] items-center rounded-full px-[9px] text-[12.5px] font-semibold md:left-[11px] md:top-[11px] md:h-[26px] md:text-[13.5px]',
          isToday ? 'bg-primary text-white' : photo ? 'bg-white/95' : meal && 'bg-white/70',
        )}
      >
        {label}
      </span>
    </button>
  );
};

export const LunchBand = ({ meal, isActive, onOpen }: Omit<TileProps, 'slot'>) => {
  const words = mealWords(meal);
  const photo = meal?.recipes?.image_url;
  const Badge = meal ? Sun : Plus;
  return (
    <button
      type="button"
      aria-label={`Midi, toute la semaine : ${words || 'à choisir'}`}
      onClick={onOpen}
      className={cn(
        'flex h-[88px] w-full flex-none items-center gap-[13px] rounded-full pl-[7px] pr-[18px] text-left text-honey-ink md:h-[104px] md:gap-[18px] md:pl-2 md:pr-6',
        meal ? 'bg-honey' : 'border-[1.5px] border-dashed [border-color:hsl(var(--honey-line))]',
        isActive && RING,
      )}
    >
      {photo ? (
        <RecipePhotoFrame src={photo} className="h-[72px] w-[72px] flex-none rounded-full md:h-[88px] md:w-[88px]" />
      ) : (
        <span className="grid h-[72px] w-[72px] flex-none place-items-center rounded-full bg-honey-soft text-honey-deep md:h-[88px] md:w-[88px]">
          <Badge className="h-7 w-7 md:h-8 md:w-8" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-honey-text md:text-[14.5px]">
          <Sun className="h-[15px] w-[15px] md:h-[17px] md:w-[17px]" />
          Midi, toute la semaine
        </span>
        <span className="line-clamp-2 font-display text-[19px] font-bold leading-[1.15] tracking-tight md:text-2xl">{words || 'Choisir le plat'}</span>
      </span>
    </button>
  );
};

export const ShopTile = ({ count, onOpen }: { count: number; onOpen: () => void }) => {
  const look = 'flex h-full w-full flex-col justify-between rounded-[15px] p-2.5 text-left md:rounded-[18px] md:p-3.5';
  const title = 'block text-[14.5px] font-semibold md:text-[17px]';
  if (count === 0) {
    return (
      <Link to="/shopping" className={cn(look, 'bg-muted text-deep')}>
        <Check className="h-[22px] w-[22px] md:h-6 md:w-6" />
        <span className="leading-tight">
          <span className={title}>Rien à ajouter</span>
          <span className="text-[12.5px] md:text-sm">Voir les courses</span>
        </span>
      </Link>
    );
  }
  return (
    <button type="button" onClick={onOpen} className={cn(look, 'bg-primary text-white hover:bg-primary/90')}>
      <ShoppingCart className="h-[22px] w-[22px] md:h-6 md:w-6" />
      <span className="leading-tight">
        <span className={title}>Aux courses</span>
        <span className="text-[12.5px] md:text-sm">{count} recette{count > 1 ? 's' : ''} à ajouter</span>
      </span>
    </button>
  );
};
