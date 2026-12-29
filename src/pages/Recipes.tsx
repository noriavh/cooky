import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutGrid, List, Plus, ShoppingCart, SlidersHorizontal, Tag as TagIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Chip, EmptyState, SearchField, SelectField } from '@/components/common/Controls';
import Panel from '@/components/common/Panel';
import PageHeader from '@/components/layout/PageHeader';
import RecipePhotoFrame from '@/components/recipes/RecipePhotoFrame';
import TagPanel from '@/components/recipes/TagPanel';
import { Button } from '@/components/ui/button';
import { Labels } from '@/domain/Labels';
import { NeededBases } from '@/domain/NeededBases';
import { RecipeCard } from '@/domain/RecipeCard';
import { RecipeFilter } from '@/domain/RecipeFilter';
import type { FilterChoices } from '@/domain/RecipeFilter';
import type { Recipe, Tag } from '@/domain/Rows';
import { Seasons } from '@/domain/Seasons';
import { useBoughtBases } from '@/hooks/useBoughtBases';
import { useProducts } from '@/hooks/useProducts';
import { useProfile } from '@/hooks/useProfile';
import { useRecipes, useTagRecipes } from '@/hooks/useRecipes';
import { useOrigins, useTags } from '@/hooks/useReferences';
import { useAddToShopping } from '@/hooks/useShopping';
import { useStoredState } from '@/hooks/useStoredState';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';

const NO_FILTER: FilterChoices = { text: '', type: '', season: false, diet: '', difficulty: '', origin: '', tag: '' };
const labels = new Labels();

type GroupKey = 'diet' | 'difficulty' | 'tag' | 'origin';

const RecipeTile = ({ recipe }: { recipe: Recipe }) => {
  const card = new RecipeCard(recipe);
  return (
    <Link to={`/recipes/${recipe.id}`} title={recipe.title} className="group flex min-w-0 flex-col gap-0.5">
      <RecipePhotoFrame src={recipe.image_url} className="mb-1 aspect-[4/3] w-full rounded-[14px] transition-[filter] group-hover:brightness-95 md:mb-1.5 md:rounded-[15px]" />
      <span className="line-clamp-2 text-sm font-semibold leading-tight group-hover:text-primary md:truncate md:text-[15px] md:leading-snug">{recipe.title}</span>
      <span className="text-[12.5px] text-muted-foreground md:hidden">{card.ShortSummary()}</span>
      <span className="hidden truncate text-[13.5px] text-muted-foreground md:block">{card.LongSummary()}</span>
    </Link>
  );
};

const RecipeRow = ({ recipe, selected, onToggle }: { recipe: Recipe; selected: boolean; onToggle: () => void }) => (
  <div className="flex min-w-0 items-center border-b border-border">
    <Link to={`/recipes/${recipe.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-[7px] md:py-2">
      <RecipePhotoFrame src={recipe.image_url} iconSize={22} className="h-[52px] w-[52px] flex-none rounded-[11px] md:w-[60px]" />
      <span className="flex min-w-0 flex-col gap-px">
        <span className="truncate text-[14.5px] font-semibold md:text-[15px]">{recipe.title}</span>
        <span className="truncate text-[12.5px] text-muted-foreground md:text-[13.5px]">{new RecipeCard(recipe).LongSummary()}</span>
      </span>
    </Link>
    <label className="-mr-[11px] grid h-11 w-11 cursor-pointer place-items-center">
      <input type="checkbox" className="round-check" aria-label={`Sélectionner ${recipe.title}`} checked={selected} onChange={onToggle} />
    </label>
  </div>
);

const Recipes = () => {
  const { data: recipes = [], isLoading, isError } = useRecipes();
  const { data: products = [] } = useProducts();
  const { data: origins = [] } = useOrigins();
  const { data: tags = [] } = useTags();
  const { data: profile } = useProfile();
  const addToShopping = useAddToShopping();
  const tagRecipes = useTagRecipes();
  const [bought] = useBoughtBases();

  const preferred: FilterChoices = { ...NO_FILTER, diet: profile?.diet && profile.diet !== 'none' ? profile.diet : '' };
  const [choices, setChoices] = useStoredState<FilterChoices>(sessionStorage, 'cooky.filters', preferred);
  const [view, setView] = useStoredState<'grid' | 'list'>(localStorage, 'cooky.view', 'grid');
  const [selected, setSelected] = useState<string[]>([]);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isTagging, setIsTagging] = useState(false);

  const change = (part: Partial<FilterChoices>) => setChoices({ ...choices, ...part });
  const filter = new RecipeFilter(choices, new Seasons(products, new Date().getMonth() + 1));
  const shown = filter.Kept(recipes);
  const isFiltered = JSON.stringify(choices) !== JSON.stringify(NO_FILTER);
  const usedOrigins = origins.filter((origin) => recipes.some((recipe) => recipe.origin_id === origin.id));
  const usedTypes = labels.RecipeTypes().filter(([type]) => recipes.some((recipe) => recipe.recipe_type === type));

  const groups: [GroupKey, string, [string, string][]][] = [
    ['diet', 'Régime', labels.Diets().filter(([diet]) => diet !== 'none')],
    ['difficulty', 'Difficulté', labels.Difficulties()],
    ['origin', 'Origine', usedOrigins.map((origin): [string, string] => [origin.id, origin.name])],
    ['tag', 'Tags', tags.map((tag): [string, string] => [tag.id, tag.name])],
  ];

  const toggle = (id: string) => setSelected(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);
  const plural = selected.length > 1 ? 's' : '';

  const shopSelection = () => {
    const dishes = recipes.filter((recipe) => selected.includes(recipe.id)).map((recipe) => ({ recipe, factor: 1 }));
    addToShopping.mutate(
      new NeededBases(dishes, bought).Lines().map(({ product, quantity, unit }) => ({ product_id: product.id, quantity, unit_id: unit?.id ?? null })),
      {
        onSuccess: () => {
          toast.success(`${selected.length} recette${plural} ajoutée${plural} aux courses`);
          setSelected([]);
        },
        onError: showFailure("Les ingrédients n'ont pas été ajoutés"),
      },
    );
  };

  const tagSelection = (tag: Tag) => {
    tagRecipes.mutate(
      { recipeIds: selected, tagId: tag.id },
      {
        onSuccess: () => {
          toast.success(`Tag « ${tag.name} » ajouté`);
          setIsTagging(false);
          setSelected([]);
        },
        onError: showFailure("Le tag n'a pas été ajouté"),
      },
    );
  };

  const viewButton = (
    <Button variant="ghost" size="icon" aria-label={view === 'grid' ? 'Afficher en liste' : 'Afficher en grille'} onClick={() => setView(view === 'grid' ? 'list' : 'grid')}>
      {view === 'grid' ? <List className="!size-5" /> : <LayoutGrid className="!size-5" />}
    </Button>
  );

  return (
    <>
      <header className="sticky top-0 z-10 flex flex-col gap-1 bg-background md:static md:gap-3">
        <PageHeader title="Recettes" detail={recipes.length > 0 ? String(shown.length) : ''}>
          <SearchField
            label="Rechercher une recette ou un ingrédient"
            value={choices.text}
            onChange={(text) => change({ text })}
            className="ml-auto hidden max-w-[460px] flex-[1_1_260px] md:flex"
          />
          <span className="hidden md:block">{viewButton}</span>
          <Button asChild variant="ghost" size="icon" className="text-primary md:hidden">
            <Link to="/recipes/new" aria-label="Nouvelle recette">
              <Plus className="!size-6" />
            </Link>
          </Button>
          <Button asChild className="hidden md:inline-flex">
            <Link to="/recipes/new">
              <Plus />
              Nouvelle recette
            </Link>
          </Button>
        </PageHeader>

        <div className="flex items-center gap-0.5 pl-4 pr-1.5 md:hidden">
          <SearchField label="Recette ou ingrédient" value={choices.text} onChange={(text) => change({ text })} className="flex-1" />
          {viewButton}
          <Button variant="ghost" size="icon" aria-label="Filtres" className="relative" onClick={() => setIsSheetOpen(true)}>
            <SlidersHorizontal className="!size-5" />
            {filter.Count() > 0 && (
              <span className="absolute right-0.5 top-[3px] h-[17px] min-w-[17px] rounded-full bg-primary text-xs font-semibold leading-[17px] text-white">{filter.Count()}</span>
            )}
          </Button>
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 md:flex-wrap md:items-center md:gap-1.5 md:overflow-visible md:px-7">
          <Chip on={choices.type === ''} onClick={() => change({ type: '' })}>Tout</Chip>
          <Chip on={choices.season} onClick={() => change({ season: !choices.season })}>De saison</Chip>
          {usedTypes.map(([type, , plural]) => (
            <Chip key={type} on={choices.type === type} onClick={() => change({ type: choices.type === type ? '' : type })}>{plural}</Chip>
          ))}
          <span className="mx-1 hidden h-[22px] w-px bg-input md:block" />
          {groups.map(([key, label, options]) => (
            <SelectField
              key={key}
              label={label}
              value={choices[key]}
              onChange={(event) => change({ [key]: event.target.value })}
              wrapperClassName="hidden md:flex"
              className={cn('h-9 w-auto rounded-full pl-3 pr-7 text-sm font-medium', choices[key] ? 'border-primary' : 'border-input')}
            >
              <option value="">{label}</option>
              {options.map(([value, text]) => (
                <option key={value} value={value}>{text}</option>
              ))}
            </SelectField>
          ))}
          {isFiltered && (
            <button type="button" onClick={() => setChoices(NO_FILTER)} className="hidden h-9 px-1 text-sm font-semibold text-primary md:block">Tout effacer</button>
          )}
        </div>
      </header>

      <div className="px-4 pb-5 pt-1 md:px-7 md:pt-4">
        {selected.length > 0 && (
          <div className="fixed inset-x-0 bottom-[calc(var(--nav-height)+env(safe-area-inset-bottom))] z-20 flex items-center gap-1 bg-deep py-1.5 pl-4 pr-2 text-sm text-white md:sticky md:inset-auto md:top-3 md:mb-3 md:rounded-[14px] md:pl-[18px]">
            <span className="flex-1 font-semibold">{selected.length} sélectionnée{plural}</span>
            <button type="button" onClick={() => setSelected([])} className="h-11 px-2 font-medium">Annuler</button>
            <button type="button" aria-label="Ajouter un tag" onClick={() => setIsTagging(true)} className="flex h-11 items-center gap-2 rounded-xl px-3 font-medium">
              <TagIcon className="h-[18px] w-[18px]" />
              <span className="hidden md:inline">Ajouter un tag</span>
            </button>
            <button type="button" disabled={addToShopping.isPending} onClick={shopSelection} className="flex h-11 items-center gap-2 rounded-xl bg-white px-3.5 font-semibold text-deep">
              <ShoppingCart className="hidden h-[18px] w-[18px] md:block" />
              Aux courses
            </button>
          </div>
        )}

        {view === 'grid' ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-3.5 md:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] md:gap-x-4 md:gap-y-[18px]">
            {shown.map((recipe) => <RecipeTile key={recipe.id} recipe={recipe} />)}
          </div>
        ) : (
          <div className="grid md:grid-cols-[repeat(auto-fill,minmax(400px,1fr))] md:gap-x-9">
            {shown.map((recipe) => (
              <RecipeRow key={recipe.id} recipe={recipe} selected={selected.includes(recipe.id)} onToggle={() => toggle(recipe.id)} />
            ))}
          </div>
        )}

        {isError && <EmptyState title="Les recettes n'ont pas pu être chargées" />}
        {!isLoading && !isError && shown.length === 0 && (
          <EmptyState title={recipes.length === 0 ? "Aucune recette pour l'instant" : 'Aucune recette ne correspond'}>
            {isFiltered && <Button variant="secondary" onClick={() => setChoices(NO_FILTER)}>Effacer les filtres</Button>}
          </EmptyState>
        )}
      </div>

      <Panel open={isSheetOpen} onClose={() => setIsSheetOpen(false)} title="Filtres">
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
          {groups.map(([key, label, options]) => (
            <div key={key}>
              <h3 className="font-sans text-[13px] font-semibold tracking-normal text-muted-foreground">{label}</h3>
              <div className="flex flex-wrap gap-x-1.5">
                {options.map(([value, text]) => (
                  <Chip key={value} on={choices[key] === value} onClick={() => change({ [key]: choices[key] === value ? '' : value })}>{text}</Chip>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-none gap-2">
          <Button variant="secondary" size="lg" onClick={() => setChoices(NO_FILTER)}>Tout effacer</Button>
          <Button size="lg" className="flex-1" onClick={() => setIsSheetOpen(false)}>
            {shown.length === 0 ? 'Aucune recette' : `Voir ${shown.length} recette${shown.length > 1 ? 's' : ''}`}
          </Button>
        </div>
      </Panel>
      <TagPanel open={isTagging} onClose={() => setIsTagging(false)} onPick={tagSelection} />
    </>
  );
};

export default Recipes;
