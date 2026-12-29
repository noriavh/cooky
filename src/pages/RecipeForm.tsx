import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Link as LinkIcon, Loader2, Minus, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import NavigationBlockerDialog from '@/components/NavigationBlockerDialog';
import { EmptyState, FormField, Segmented, SelectField } from '@/components/common/Controls';
import QuantityField from '@/components/common/QuantityField';
import BasesEditor from '@/components/recipes/BasesEditor';
import type { BaseRow } from '@/components/recipes/BasesEditor';
import IngredientsEditor from '@/components/recipes/IngredientsEditor';
import type { IngredientRow } from '@/components/recipes/IngredientsEditor';
import PhotoField from '@/components/recipes/PhotoField';
import ReadyProductField from '@/components/recipes/ReadyProductField';
import type { ReadyChoice } from '@/components/recipes/ReadyProductField';
import StepsEditor from '@/components/recipes/StepsEditor';
import type { StepRow } from '@/components/recipes/StepsEditor';
import TagPanel from '@/components/recipes/TagPanel';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { DietScale } from '@/domain/DietScale';
import { Labels } from '@/domain/Labels';
import { Quantity } from '@/domain/Quantity';
import { RecipeYield } from '@/domain/RecipeYield';
import type { Difficulty, PriceLevel, Recipe, RecipeType, Tag } from '@/domain/Rows';
import { useNavigationBlocker } from '@/hooks/useNavigationBlocker';
import { useRecipe, useRecipes, useSaveRecipe } from '@/hooks/useRecipes';
import { useAisles, useOrigins } from '@/hooks/useReferences';
import { RecipePhotoFile, StoredPhoto } from '@/lib/RecipePhotoFile';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';

const labels = new Labels();

interface FormState {
  title: string;
  description: string;
  type: RecipeType;
  difficulty: Difficulty;
  budget: PriceLevel;
  prep: number | null;
  cook: number | null;
  servings: number;
  originId: string;
  source: string;
  imageUrl: string | null;
  photo: File | null;
  tags: Tag[];
  ingredients: IngredientRow[];
  steps: StepRow[];
  yieldQuantity: number;
  yieldUnit: string;
  ready: ReadyChoice | null;
  bases: BaseRow[];
}

const initialState = (recipe: Recipe | null): FormState => ({
  title: recipe?.title ?? '',
  description: recipe?.description ?? '',
  type: recipe?.recipe_type ?? 'plat',
  difficulty: recipe?.difficulty ?? 'facile',
  budget: recipe?.price_level ?? '1',
  prep: recipe?.prep_time ?? null,
  cook: recipe?.cook_time ?? null,
  servings: recipe?.servings ?? 4,
  originId: recipe?.origin_id ?? '',
  source: recipe?.source_url ?? '',
  imageUrl: recipe?.image_url ?? null,
  photo: null,
  tags: recipe?.recipe_tags.map((link) => link.tags) ?? [],
  ingredients:
    recipe?.ingredients.map((row) => ({ key: row.id, product: row.shopping_products, quantity: row.quantity, unitId: row.unit_id })) ?? [],
  steps: recipe?.steps.map((step) => ({ key: step.id, text: step.content, is_title: step.is_title })) ?? [{ key: 'first', text: '', is_title: false }],
  yieldQuantity: recipe?.yield_quantity ?? recipe?.servings ?? 4,
  yieldUnit: recipe?.yield_unit ?? '',
  ready: recipe?.ready_product ? { product: recipe.ready_product, quantity: recipe.ready_quantity, unitId: recipe.ready_unit_id } : null,
  bases: recipe?.recipe_bases.map(({ base, quantity }) => ({ key: base.id, base, quantity })) ?? [],
});

const Minutes = ({ label, value, onChange }: { label: string; value: number | null; onChange: (value: number | null) => void }) => (
  <label className="field flex h-11 items-center px-[11px] md:h-10 md:w-24">
    <QuantityField
      label={`${label}, en minutes`}
      value={value}
      onCommit={(minutes) => onChange(minutes === null ? null : Math.round(minutes))}
      className="h-8 w-10 min-w-0 flex-1 bg-transparent font-semibold outline-none"
    />
    <span className="text-[13.5px] text-muted-foreground">min</span>
  </label>
);

interface StepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  className?: string;
}

const Stepper = ({ label, value, onChange, className }: StepperProps) => {
  const next = new Quantity(value);
  const button = 'grid h-9 w-9 flex-none place-items-center rounded-[10px] text-primary hover:bg-accent';
  return (
    <div className={cn('field flex h-11 items-center justify-between md:h-10', className)}>
      <button type="button" aria-label={`${label}, moins`} onClick={() => onChange(next.Decreased())} className={button}>
        <Minus className="h-4 w-4" />
      </button>
      <QuantityField label={label} value={value} onCommit={(amount) => amount && onChange(amount)} className="h-9 w-11 bg-transparent text-center font-semibold outline-none" />
      <button type="button" aria-label={`${label}, plus`} onClick={() => onChange(next.Increased())} className={button}>
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
};

const RecipeEditor = ({ recipe }: { recipe: Recipe | null }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: aisles = [] } = useAisles();
  const { data: origins = [] } = useOrigins();
  const { data: recipes = [] } = useRecipes();
  const saveRecipe = useSaveRecipe();
  const [form, setForm] = useState<FormState>(() => initialState(recipe));
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTagging, setIsTagging] = useState(false);
  const { isBlocked, confirmNavigation, cancelNavigation } = useNavigationBlocker({ when: isDirty && !isSaving });

  const isBase = form.type === 'base';
  const isUsed = recipes.some((other) => other.recipe_bases.some((link) => link.base.id === recipe?.id));
  const canHaveBases = !isBase && !isUsed;
  const yieldUnit = form.yieldUnit.trim() || null;
  const yieldQuantity = isBase || yieldUnit ? form.yieldQuantity : null;
  const given = new RecipeYield({ yield_quantity: yieldQuantity, yield_unit: yieldUnit, servings: form.servings });

  const change = (part: Partial<FormState>) => {
    setForm((current) => ({ ...current, ...part }));
    setIsDirty(true);
  };

  const leave = () => navigate(recipe ? `/recipes/${recipe.id}` : '/recipes', { replace: true });

  const toggleTag = (tag: Tag) =>
    change({ tags: form.tags.some((other) => other.id === tag.id) ? form.tags.filter((other) => other.id !== tag.id) : [...form.tags, tag] });

  const save = async () => {
    if (!form.title.trim()) return toast.error('Donne un titre à la recette.');
    setIsSaving(true);
    try {
      const imageUrl = form.photo ? await new RecipePhotoFile(form.photo, user?.id ?? '').PublicUrl() : form.imageUrl;
      const id = await saveRecipe.mutateAsync({
        id: recipe?.id ?? null,
        fields: {
          title: form.title.trim(),
          description: form.description.trim() || null,
          image_url: imageUrl,
          recipe_type: form.type,
          difficulty: form.difficulty,
          price_level: form.budget,
          prep_time: form.prep,
          cook_time: form.cook,
          servings: form.servings,
          origin_id: form.originId || null,
          source_url: form.source.trim() || null,
          diet: new DietScale(aisles).Of(form.ingredients.map((row) => row.product)),
          yield_quantity: yieldQuantity,
          yield_unit: yieldUnit,
          ready_product_id: form.ready?.product.id ?? null,
          ready_quantity: form.ready?.quantity ?? null,
          ready_unit_id: form.ready?.unitId ?? null,
        },
        ingredients: form.ingredients.map((row) => ({ product_id: row.product.id, quantity: row.quantity, unit_id: row.unitId })),
        steps: form.steps.filter((step) => step.text.trim() !== '').map((step) => (step.is_title ? { title: step.text.trim() } : step.text.trim())),
        tagIds: form.tags.map((tag) => tag.id),
        bases: canHaveBases ? form.bases.map((row) => ({ base_id: row.base.id, quantity: row.quantity })) : [],
      });
      if (recipe?.image_url && recipe.image_url !== imageUrl) void new StoredPhoto(recipe.image_url).Discard();
      toast.success('Recette enregistrée');
      navigate(`/recipes/${id}`, { replace: true });
    } catch (error) {
      setIsSaving(false);
      showFailure("La recette n'a pas été enregistrée")(error);
    }
  };

  return (
    <div className="pb-8 md:px-7">
      <header className="sticky top-0 z-30 flex items-center gap-1 border-b border-border bg-background px-1.5 py-1.5 md:-mx-7 md:gap-2 md:px-7 md:py-3">
        <Button variant="ghost" size="icon" aria-label="Retour" onClick={leave} className="md:-ml-3">
          <ArrowLeft className="!size-5" />
        </Button>
        <h1 className="flex-1 truncate text-lg md:flex-none md:text-xl">{recipe ? 'Modifier la recette' : 'Nouvelle recette'}</h1>
        <span role="status" className="hidden flex-1 pl-1.5 text-sm text-muted-foreground md:block">{isDirty && 'Modifications non enregistrées'}</span>
        <Button variant="ghost" onClick={leave} className="hidden md:inline-flex">Annuler</Button>
        <Button onClick={save} disabled={isSaving} className="mr-2.5 md:mr-0">
          {isSaving ? <Loader2 className="animate-spin" /> : <Check />}
          Enregistrer
        </Button>
      </header>

      <div className="mx-auto flex max-w-[1172px] flex-col gap-4 px-4 pt-4 md:gap-5 md:px-0 md:pt-[18px]">
        <div className="grid gap-4 md:gap-6 lg:grid-cols-[224px_minmax(0,1fr)]">
          <PhotoField
            url={form.imageUrl}
            file={form.photo}
            onPick={(photo) => change({ photo })}
            onRemove={() => change({ photo: null, imageUrl: null })}
            className="h-[150px] lg:h-[200px]"
          />
          <div className="flex min-w-0 flex-col gap-3">
            <input
              type="text"
              aria-label="Titre de la recette"
              placeholder="Titre de la recette"
              maxLength={160}
              autoFocus={!recipe}
              value={form.title}
              onChange={(event) => change({ title: event.target.value })}
              className="field h-[50px] rounded-[13px] px-3.5 font-display !text-xl font-bold tracking-tight md:!text-[25px]"
            />
            <div className="grid grid-cols-2 gap-x-3 gap-y-3 md:flex md:flex-wrap md:gap-x-3.5">
              <FormField label="Type">
                <SelectField label="Type" value={form.type} onChange={(event) => change({ type: event.target.value as RecipeType })} className="md:h-10 md:w-[142px]">
                  {labels.RecipeTypes().map(([type, label]) => <option key={type} value={type}>{label}</option>)}
                </SelectField>
              </FormField>
              {!isBase && (
                <FormField label="Portions">
                  <Stepper label="Portions" value={form.servings} onChange={(servings) => change({ servings: Math.round(servings) })} />
                </FormField>
              )}
              {(isBase || isUsed || yieldUnit) && (
                <FormField label="Donne" className="col-span-2">
                  <div className="flex gap-1.5">
                    <Stepper label="Quantité donnée" value={form.yieldQuantity} onChange={(yieldQuantity) => change({ yieldQuantity })} className="w-[128px] flex-none" />
                    <input
                      type="text"
                      aria-label="Unité de ce que donne la base"
                      placeholder="pâtons, g, bol"
                      maxLength={40}
                      value={form.yieldUnit}
                      onChange={(event) => change({ yieldUnit: event.target.value })}
                      className="field h-11 min-w-0 flex-1 px-3 md:h-10 md:w-[130px] md:flex-none"
                    />
                  </div>
                </FormField>
              )}
              {(isBase || isUsed || form.ready) && <ReadyProductField choice={form.ready} given={given.Label(given.Amount())} onChange={(ready) => change({ ready })} />}
              <FormField label="Préparation"><Minutes label="Préparation" value={form.prep} onChange={(prep) => change({ prep })} /></FormField>
              <FormField label="Cuisson"><Minutes label="Cuisson" value={form.cook} onChange={(cook) => change({ cook })} /></FormField>
              <FormField label="Difficulté" className="col-span-2">
                <Segmented label="Difficulté" value={form.difficulty} options={labels.Difficulties()} onChange={(difficulty) => change({ difficulty })} />
              </FormField>
              <FormField label="Budget">
                <Segmented label="Budget" value={form.budget} options={labels.Budgets()} onChange={(budget) => change({ budget })} />
              </FormField>
              <FormField label="Origine">
                <SelectField label="Origine" value={form.originId} onChange={(event) => change({ originId: event.target.value })} className="h-10 md:w-[142px]">
                  <option value="">Aucune</option>
                  {origins.map((origin) => <option key={origin.id} value={origin.id}>{origin.name}</option>)}
                </SelectField>
              </FormField>
              <FormField label="Tags" className="col-span-2">
                <div className="flex min-h-10 flex-wrap items-center gap-1.5">
                  {form.tags.map((tag) => (
                    <span key={tag.id} className="flex h-[34px] items-center rounded-full bg-secondary pl-3 text-sm font-medium text-deep">
                      {tag.name}
                      <button type="button" aria-label={`Retirer ${tag.name}`} onClick={() => toggleTag(tag)} className="grid h-[34px] w-8 place-items-center">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => setIsTagging(true)}
                    className="flex h-[34px] items-center gap-1.5 rounded-full border border-dashed pl-2.5 pr-3 text-sm font-semibold text-primary [border-color:hsl(var(--dashed))] hover:bg-accent"
                  >
                    <Plus className="h-[15px] w-[15px]" />
                    Ajouter
                  </button>
                </div>
              </FormField>
              <FormField label="Lien source" className="col-span-2 min-w-[180px] flex-1">
                <label className="field flex h-11 items-center gap-2 px-3 text-muted-foreground md:h-10">
                  <LinkIcon className="h-[15px] w-[15px] flex-none" />
                  <input
                    type="url"
                    inputMode="url"
                    aria-label="Lien source"
                    placeholder="https://"
                    value={form.source}
                    onChange={(event) => change({ source: event.target.value })}
                    className="min-w-0 flex-1 bg-transparent text-foreground outline-none"
                  />
                </label>
              </FormField>
            </div>
          </div>
        </div>
        <FormField label="Description">
          <input
            type="text"
            aria-label="Description"
            placeholder="Une phrase pour donner envie (facultatif)"
            value={form.description}
            onChange={(event) => change({ description: event.target.value })}
            className="field h-11 px-3.5 md:h-10"
          />
        </FormField>
        {canHaveBases && <BasesEditor rows={form.bases} recipes={recipes.filter((other) => other.id !== recipe?.id)} onChange={(bases) => change({ bases })} />}
        <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <IngredientsEditor rows={form.ingredients} onChange={(ingredients) => change({ ingredients })} />
          <StepsEditor rows={form.steps} onChange={(steps) => change({ steps })} />
        </div>
      </div>

      <TagPanel open={isTagging} onClose={() => setIsTagging(false)} selected={form.tags.map((tag) => tag.id)} onPick={toggleTag} />
      <NavigationBlockerDialog isOpen={isBlocked} onConfirm={confirmNavigation} onCancel={cancelNavigation} />
    </div>
  );
};

const RecipeForm = () => {
  const { id } = useParams<{ id: string }>();
  const { data: recipe, isLoading, isPlaceholderData } = useRecipe(id);

  if (!id) return <RecipeEditor key="new" recipe={null} />;
  if (isLoading || isPlaceholderData) {
    return (
      <div className="grid min-h-[60dvh] place-items-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Chargement" />
      </div>
    );
  }
  if (!recipe) return <EmptyState title="Cette recette n'existe pas ou plus" />;
  return <RecipeEditor key={recipe.id} recipe={recipe} />;
};

export default RecipeForm;
