import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, Check, Ellipsis, ExternalLink, FileDown, Loader2, Minus, Pencil, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import ActionMenu from '@/components/common/ActionMenu';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/Controls';
import RecipePhotoFrame from '@/components/recipes/RecipePhotoFrame';
import { Button } from '@/components/ui/button';
import PlanRecipePanel from '@/components/week/PlanRecipePanel';
import { Quantity } from '@/domain/Quantity';
import { RecipeCard } from '@/domain/RecipeCard';
import type { Recipe } from '@/domain/Rows';
import { useDeleteRecipe, useRecipe } from '@/hooks/useRecipes';
import { useAddToShopping } from '@/hooks/useShopping';
import { StoredPhoto } from '@/lib/RecipePhotoFile';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';

const scaled = (recipe: Recipe, servings: number) => servings / (recipe.servings ?? 4);

const Servings = ({ servings, onChange, compact }: { servings: number; onChange: (servings: number) => void; compact: boolean }) => {
  const button = 'grid h-11 w-11 place-items-center rounded-xl text-primary hover:bg-accent md:h-10 md:w-10';
  const text = <span className="font-semibold md:text-[14.5px]">{compact ? `${servings} pers.` : `Pour ${servings} personne${servings > 1 ? 's' : ''}`}</span>;
  return (
    <>
      {!compact && text}
      <div className="-mr-1.5 flex items-center gap-1 md:-mr-2.5 md:gap-0">
        <button type="button" aria-label="Une personne de moins" className={button} onClick={() => onChange(Math.max(1, servings - 1))}>
          <Minus className="h-5 w-5 md:h-[18px] md:w-[18px]" />
        </button>
        {compact && text}
        <button type="button" aria-label="Une personne de plus" className={button} onClick={() => onChange(servings + 1)}>
          <Plus className="h-5 w-5 md:h-[18px] md:w-[18px]" />
        </button>
      </div>
    </>
  );
};

const Ingredients = ({ recipe, servings }: { recipe: Recipe; servings: number }) => (
  <ul>
    {recipe.ingredients.map((ingredient) => (
      <li key={ingredient.id} className="flex gap-3.5 border-t border-border py-[8.5px]">
        <span className="w-[62px] flex-none font-semibold tabular-nums text-primary">
          {new Quantity(ingredient.quantity, ingredient.units?.abbreviation ?? ingredient.units?.name ?? null).Scaled(scaled(recipe, servings)).Label()}
        </span>
        <span>{ingredient.shopping_products.name}</span>
      </li>
    ))}
  </ul>
);

const Steps = ({ recipe }: { recipe: Recipe }) => (
  <ol className="flex flex-col gap-3.5 md:gap-3">
    {recipe.steps.map((step, index) => (
      <li key={step.id} className="flex gap-3 md:gap-3.5">
        <span className="min-w-[22px] flex-none font-display text-xl font-bold leading-[1.1] text-primary">{index + 1}</span>
        <span className="max-w-[68ch] whitespace-pre-line text-pretty leading-[1.48]">{step.content}</span>
      </li>
    ))}
  </ol>
);

const RecipeDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: recipe, isLoading } = useRecipe(id);
  const deleteRecipe = useDeleteRecipe();
  const addToShopping = useAddToShopping();
  const [chosenServings, setChosenServings] = useState<number | null>(null);
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients');
  const [isPlanning, setIsPlanning] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  if (isLoading) {
    return (
      <div className="grid min-h-[60dvh] place-items-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Chargement" />
      </div>
    );
  }
  if (!recipe) {
    return (
      <EmptyState title="Cette recette n'existe pas ou plus">
        <Button asChild variant="secondary">
          <Link to="/recipes">Voir les recettes</Link>
        </Button>
      </EmptyState>
    );
  }

  const servings = chosenServings ?? recipe.servings ?? 4;
  const card = new RecipeCard(recipe);

  const changeServings = (next: number) => {
    setChosenServings(next);
    setIsAdded(false);
  };

  const shop = () => {
    const items = recipe.ingredients.map(({ product_id, quantity, unit_id }) => ({
      product_id,
      quantity: quantity === null ? null : quantity * scaled(recipe, servings),
      unit_id,
    }));
    addToShopping.mutate(items, {
      onSuccess: () => {
        setIsAdded(true);
        toast.success(`${items.length} ingrédient${items.length > 1 ? 's' : ''} dans les courses`, {
          action: { label: 'Voir', onClick: () => navigate('/shopping') },
        });
      },
      onError: showFailure("Les ingrédients n'ont pas été ajoutés"),
    });
  };

  const exportPdf = async () => {
    try {
      const [{ jsPDF }, { RecipePdf }] = await Promise.all([import('jspdf'), import('@/lib/RecipePdf')]);
      await new RecipePdf(recipe, servings, new jsPDF()).Save();
    } catch (error) {
      showFailure("Le PDF n'a pas été créé")(error);
    }
  };

  const remove = () =>
    deleteRecipe.mutate(recipe.id, {
      onSuccess: () => {
        if (recipe.image_url) void new StoredPhoto(recipe.image_url).Discard();
        toast.success('Recette supprimée');
        navigate('/recipes', { replace: true });
      },
      onError: showFailure("La recette n'a pas été supprimée"),
    });

  const roundButton = 'grid h-11 w-11 place-items-center rounded-full bg-white/95 text-foreground';
  const shopIcon = isAdded ? <Check /> : <ShoppingCart />;
  const canShop = recipe.ingredients.length > 0 && !isAdded && !addToShopping.isPending;
  const source = recipe.source_url && /^https?:\/\//.test(recipe.source_url) && (
    <a href={recipe.source_url} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 text-sm font-semibold text-primary md:h-auto">
      <ExternalLink className="h-4 w-4" />
      Recette d'origine
    </a>
  );

  return (
    <>
      <div className="pb-[calc(70px+env(safe-area-inset-bottom))] md:hidden">
        <div className="relative h-[184px]">
          <RecipePhotoFrame src={recipe.image_url} iconSize={56} className="h-full w-full" />
          <div className="absolute inset-x-3 top-2.5 flex justify-between">
            <Link to="/recipes" aria-label="Retour aux recettes" className={roundButton}>
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <ActionMenu
              trigger={
                <button type="button" aria-label="Autres actions" className={roundButton}>
                  <Ellipsis className="h-5 w-5" />
                </button>
              }
              actions={[
                { icon: FileDown, label: 'Exporter en PDF', onSelect: exportPdf },
                { icon: Pencil, label: 'Modifier', onSelect: () => navigate(`/recipes/${recipe.id}/edit`) },
                { icon: Trash2, label: 'Supprimer', onSelect: () => setIsDeleting(true), danger: true },
              ]}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1 px-4 pb-1 pt-3">
          <h1 className="text-balance text-[23px] leading-[1.15]">{recipe.title}</h1>
          <p className="text-[13.5px] text-muted-foreground">{[card.Time(), card.Facts()].filter(Boolean).join(' · ')}</p>
          {recipe.description && <p className="mt-1 text-sm">{recipe.description}</p>}
        </div>
        <div className="sticky top-0 z-10 grid grid-cols-2 border-b border-border bg-background px-4">
          {([['ingredients', 'Ingrédients'], ['steps', 'Préparation']] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={cn('h-11 border-b-[2.5px] font-semibold', tab === key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === 'ingredients' ? (
          <div className="px-4 pb-4 pt-1.5">
            <div className="flex items-center justify-between">
              <Servings servings={servings} onChange={changeServings} compact={false} />
            </div>
            <Ingredients recipe={recipe} servings={servings} />
          </div>
        ) : (
          <div className="flex flex-col gap-3.5 px-4 pb-5 pt-3">
            {card.Timing() && <p className="text-[13.5px] text-muted-foreground">{card.Timing()}</p>}
            <Steps recipe={recipe} />
            {source}
          </div>
        )}
        <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-border bg-card px-4 pb-[calc(11px+env(safe-area-inset-bottom))] pt-[9px]">
          <Button variant="secondary" size="lg" className="px-4" onClick={() => setIsPlanning(true)}>
            <CalendarPlus />
            Planifier
          </Button>
          <Button size="lg" className="flex-1" onClick={shop} disabled={!canShop}>
            {shopIcon}
            {isAdded ? 'Ajouté' : 'Aux courses'}
          </Button>
        </div>
      </div>

      <div className="mx-auto hidden max-w-[1196px] flex-col gap-3.5 px-7 pt-4 md:flex">
        <div className="flex items-center gap-1">
          <Button asChild variant="ghost" className="-ml-3.5 mr-auto">
            <Link to="/recipes">
              <ArrowLeft />
              Recettes
            </Link>
          </Button>
          <Button variant="ghost" onClick={exportPdf}>
            <FileDown />
            PDF
          </Button>
          <Button asChild variant="ghost">
            <Link to={`/recipes/${recipe.id}/edit`}>
              <Pencil />
              Modifier
            </Link>
          </Button>
          <Button variant="danger" size="icon" aria-label="Supprimer la recette" onClick={() => setIsDeleting(true)}>
            <Trash2 />
          </Button>
        </div>
        <div className="grid items-start gap-x-10 gap-y-6 md:max-lg:grid-cols-1 lg:grid-cols-[minmax(300px,400px)_minmax(0,1fr)]">
          <div className="flex flex-col gap-3.5">
            <RecipePhotoFrame src={recipe.image_url} iconSize={72} className="aspect-[16/10] w-full rounded-[18px]" />
            <section className="rounded-[18px] bg-card px-5 pb-2 pt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <h2 className="text-xl">Ingrédients</h2>
                <Servings servings={servings} onChange={changeServings} compact />
              </div>
              <Ingredients recipe={recipe} servings={servings} />
            </section>
          </div>
          <div className="flex min-w-0 flex-col gap-[18px] max-lg:order-first">
            <div className="flex flex-col gap-2">
              <h1 className="text-balance text-[38px] leading-[1.08] tracking-[-.03em]">{recipe.title}</h1>
              <p className="text-muted-foreground">{[card.Timing(), card.Facts()].filter(Boolean).join(' · ')}</p>
              {recipe.description && <p className="max-w-[68ch]">{recipe.description}</p>}
              {source}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={shop} disabled={!canShop}>
                {shopIcon}
                {isAdded ? 'Ajouté aux courses' : 'Ajouter aux courses'}
              </Button>
              <Button variant="secondary" onClick={() => setIsPlanning(true)}>
                <CalendarPlus />
                Planifier
              </Button>
            </div>
            <section className="border-t border-border pt-4">
              <h2 className="mb-3 text-xl">Préparation</h2>
              <Steps recipe={recipe} />
            </section>
          </div>
        </div>
      </div>

      <PlanRecipePanel recipe={recipe} open={isPlanning} onClose={() => setIsPlanning(false)} />
      <ConfirmDialog
        open={isDeleting}
        onClose={() => setIsDeleting(false)}
        onConfirm={remove}
        title={`Supprimer « ${recipe.title} » ?`}
        message="La recette disparaît pour vous deux, avec ses étapes et sa place dans la semaine. C'est définitif."
        action="Supprimer"
      />
    </>
  );
};

export default RecipeDetail;
