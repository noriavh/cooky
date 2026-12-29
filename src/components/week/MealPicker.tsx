import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Sun } from 'lucide-react';
import { SearchField } from '@/components/common/Controls';
import RecipePhotoFrame from '@/components/recipes/RecipePhotoFrame';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ComposedRecipe } from '@/domain/ComposedRecipe';
import type { Meal, SlotKey } from '@/domain/Meal';
import type { MealRecipe, Recipe } from '@/domain/Rows';
import { SearchText } from '@/domain/SearchText';
import { Seasons } from '@/domain/Seasons';
import { SlotLabel } from '@/domain/SlotLabel';
import { useProducts } from '@/hooks/useProducts';
import { useRecipes } from '@/hooks/useRecipes';
import type { WeekPlan } from '@/hooks/useWeek';
import { cn } from '@/lib/utils';
import { LUNCH_WORDS, QUICK_CHOICES, mealWords } from './MealWords';

export type ChosenMeal = Meal & { recipes: MealRecipe | null };

interface MealPickerProps {
  slot: SlotKey;
  days: string[];
  plan: WeekPlan;
  onMove: (slot: SlotKey) => void;
  onPick: (meal: ChosenMeal | null) => void;
}

const NOTHING: ChosenMeal = { recipe_id: null, choice: null, custom_text: null, recipes: null };

const capitalized = (text: string) => text.trim().charAt(0).toUpperCase() + text.trim().slice(1);

const OtherForm = ({ initial, onCancel, onSave }: { initial: string; onCancel: () => void; onSave: (text: string) => void }) => {
  const [text, setText] = useState(initial);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) onSave(capitalized(text));
      }}
      className="flex flex-col gap-1 rounded-2xl bg-secondary px-3 pb-3 pt-1.5"
    >
      <div className="flex items-center justify-between">
        <label htmlFor="other-meal" className="font-semibold">Autre</label>
        <button type="button" onClick={onCancel} className="h-11 px-1 text-sm font-semibold text-primary">Annuler</button>
      </div>
      <div className="flex gap-2">
        <Input id="other-meal" autoFocus maxLength={60} placeholder="Pizza, restes, fête" value={text} onChange={(event) => setText(event.target.value)} />
        <Button type="submit" disabled={!text.trim()}>OK</Button>
      </div>
    </form>
  );
};

const MealPicker = ({ slot, days, plan, onMove, onPick }: MealPickerProps) => {
  const { data: known } = useRecipes();
  const recipes = useMemo(() => (known ?? []).filter((recipe) => recipe.recipe_type !== 'base'), [known]);
  const { data: products = [] } = useProducts();
  const [query, setQuery] = useState('');
  const [isWriting, setIsWriting] = useState(false);
  const isLunch = slot === 'lunch';
  const chosen = plan[slot];
  const searched = new SearchText(query);

  const ranked = useMemo(() => {
    const seasons = new Seasons(products, new Date().getMonth() + 1);
    const seasonal = new Set(recipes.filter((recipe) => seasons.AreInSeason(new ComposedRecipe(recipe).Ingredients())).map((recipe) => recipe.id));
    const rank = (recipe: Recipe) => {
      const isMeal = isLunch ? recipe.recipe_type === 'soupe' : recipe.recipe_type === 'plat';
      const isPossible = ['plat', 'soupe', 'entree'].includes(recipe.recipe_type);
      return (isMeal ? 0 : isPossible ? 2 : 4) + (seasonal.has(recipe.id) ? 0 : 1);
    };
    return recipes
      .filter((recipe) => !['dessert', 'boisson', 'gouter'].includes(recipe.recipe_type))
      .sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title, 'fr'));
  }, [recipes, products, isLunch]);

  const found = searched.IsEmpty()
    ? ranked
    : recipes.filter((recipe) => {
        const names = new ComposedRecipe(recipe).Ingredients().map((row) => row.shopping_products.name);
        return [recipe.title, ...recipe.recipe_bases.map((link) => link.base.title), ...names].some((name) => searched.IsWithin(name));
      });

  const pick = (meal: ChosenMeal | null) => {
    setQuery('');
    setIsWriting(false);
    onPick(meal);
  };
  const pickText = (text: string) => pick({ ...NOTHING, custom_text: text });
  const pickRecipe = ({ id, title, image_url }: MealRecipe) => pick({ ...NOTHING, recipe_id: id, recipes: { id, title, image_url } });
  const move = (next: SlotKey) => {
    setQuery('');
    setIsWriting(false);
    onMove(next);
  };

  const quickLook = 'flex min-w-0 flex-col items-center justify-center gap-1 rounded-[14px] text-[13px] font-semibold md:text-[13.5px]';
  const pickedRing = 'ring-2 ring-primary ring-offset-2 ring-offset-card';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-none flex-col gap-2">
        <div className="flex gap-2.5">
          <button
            type="button"
            aria-label={`Midi de la semaine${plan.lunch ? ', choisi' : ', à choisir'}`}
            aria-pressed={isLunch}
            onClick={() => move('lunch')}
            className={cn(
              'flex h-[46px] w-[52px] flex-none flex-col items-center justify-center rounded-full border-[1.5px] text-[13px] font-semibold leading-[1.15] md:w-[66px]',
              isLunch ? 'border-honey-deep bg-honey-deep text-white' : plan.lunch ? 'border-honey bg-honey text-honey-ink' : 'border-dashed border-honey-line text-honey-ink',
            )}
          >
            <Sun className="h-4 w-4" />
            Midi
          </button>
          <div role="group" aria-label="Jour à remplir" className="grid min-w-0 flex-1 grid-cols-7 gap-1">
            {days.map((day) => {
              const label = new SlotLabel(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={`${label.Long()}${plan[day] ? ', choisi' : ', à choisir'}`}
                  aria-pressed={day === slot}
                  onClick={() => move(day)}
                  className={cn(
                    'flex h-[46px] flex-col items-center justify-center rounded-xl border-[1.5px] leading-[1.2]',
                    day === slot ? 'border-primary bg-primary text-white' : plan[day] ? 'border-secondary bg-secondary' : 'border-dashed [border-color:hsl(var(--dashed))]',
                  )}
                >
                  <span className="text-sm font-semibold">{label.Initial()}</span>
                  <span className="text-xs">{label.DayNumber()}</span>
                </button>
              );
            })}
          </div>
        </div>

        {chosen && (
          <div className="flex min-h-11 items-center gap-1 text-sm">
            <span className="min-w-0 flex-1 truncate">
              <span className="text-muted-foreground">Choisi : </span>
              <span className="font-semibold">{mealWords(chosen)}</span>
            </span>
            {chosen.recipe_id && <Link to={`/recipes/${chosen.recipe_id}`} className="flex h-11 items-center px-[9px] font-semibold text-primary">Voir</Link>}
            <button type="button" onClick={() => pick(null)} className="h-11 pl-[9px] pr-1 font-semibold text-destructive">Retirer</button>
          </div>
        )}

        {isWriting ? (
          <OtherForm initial={chosen?.custom_text ?? ''} onCancel={() => setIsWriting(false)} onSave={pickText} />
        ) : (
          <>
            <div role="group" aria-label="Choix rapides" className="grid grid-cols-5 gap-[7px]">
              {isLunch
                ? LUNCH_WORDS.map((word) => (
                    <button key={word} type="button" aria-pressed={chosen?.custom_text === word} onClick={() => pickText(word)} className={cn(quickLook, 'h-[46px] bg-honey-pale', chosen?.custom_text === word && pickedRing)}>
                      {word}
                    </button>
                  ))
                : QUICK_CHOICES.map(({ key, label, icon: Icon, background }) => (
                    <button key={key} type="button" aria-pressed={chosen?.choice === key} onClick={() => pick({ ...NOTHING, choice: key })} className={cn(quickLook, 'h-[58px]', background, chosen?.choice === key && pickedRing)}>
                      <Icon className="h-5 w-5" />
                      {label}
                    </button>
                  ))}
              <button type="button" onClick={() => setIsWriting(true)} className={cn(quickLook, 'bg-slot-autre', isLunch ? 'h-[46px]' : 'h-[58px]')}>
                {!isLunch && <Pencil className="h-5 w-5" />}
                Autre
              </button>
            </div>
            <SearchField label="Chercher une recette" value={query} onChange={setQuery} className="h-[46px] border-input" />
          </>
        )}
      </div>
      <div className="no-scrollbar -mx-1 mt-2 min-h-0 flex-1 overflow-y-auto px-1 pb-4 pt-1">
        <div className="grid grid-cols-3 gap-x-[9px] gap-y-3 md:gap-x-3">
          {found.map((recipe) => (
            <button key={recipe.id} type="button" onClick={() => pickRecipe(recipe)} className="flex min-w-0 flex-col gap-[5px] text-left">
              <RecipePhotoFrame src={recipe.image_url} className={cn('aspect-[4/3] w-full rounded-xl', chosen?.recipe_id === recipe.id && pickedRing)} />
              <span className="line-clamp-2 text-[12.5px] font-semibold leading-tight md:text-[13.5px]">{recipe.title}</span>
            </button>
          ))}
        </div>
        {found.length === 0 && !searched.IsEmpty() && (
          <div className="flex flex-col items-center gap-3 py-5 text-sm text-muted-foreground">
            Aucune recette ne correspond.
            <Button variant="secondary" onClick={() => pickText(capitalized(query))}>
              <Pencil />
              Écrire « {capitalized(query)} »
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MealPicker;
