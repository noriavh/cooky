import { Briefcase, House, PartyPopper, Utensils } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { QuickChoice } from '@/domain/Meal';
import type { SlotMeal } from '@/hooks/useWeek';

interface QuickChoiceLook {
  key: QuickChoice;
  label: string;
  icon: LucideIcon;
  background: string;
}

export const QUICK_CHOICES: QuickChoiceLook[] = [
  { key: 'parents', label: 'Parents', icon: House, background: 'bg-slot-parents' },
  { key: 'amis', label: 'Amis', icon: PartyPopper, background: 'bg-slot-amis' },
  { key: 'boulot', label: 'Boulot', icon: Briefcase, background: 'bg-slot-boulot' },
  { key: 'sortir', label: 'Sortir', icon: Utensils, background: 'bg-slot-sortir' },
];

export const LUNCH_WORDS = ['Soupe', 'Wraps', 'Tartines', 'Salade'];

export const mealWords = (meal: SlotMeal | undefined): string => {
  if (!meal) return '';
  const quick = QUICK_CHOICES.find((choice) => choice.key === meal.choice);
  return meal.recipes?.title ?? quick?.label ?? meal.custom_text ?? '';
};
