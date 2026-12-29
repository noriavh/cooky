import { useEffect, useState } from 'react';
import { ChefHat, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ProductField from '@/components/products/ProductField';
import {
  JournalMeal,
  useGetOrCreateJournalMeal,
  useAddJournalItems,
  useRemoveJournalItem,
  useUpdateJournalMeal,
  useDeleteJournalMeal,
} from '@/hooks/useFoodJournal';
import { JournalScore, JournalSlotType, slotLabel } from '@/lib/journal';
import MealScorePicker from './MealScorePicker';
import RecipeIngredientsPanel from './RecipeIngredientsPanel';
import type { PickedIngredient } from './IngredientChecklist';
import { toast } from 'sonner';

interface MealSlotCardProps {
  date: string;
  slotType: JournalSlotType;
  slotName?: string | null;
  meal: JournalMeal | null;
}

const MealSlotCard = ({ date, slotType, slotName, meal }: MealSlotCardProps) => {
  const [note, setNote] = useState(meal?.note ?? '');
  const [isRecipeDialogOpen, setIsRecipeDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const getOrCreateMeal = useGetOrCreateJournalMeal();
  const addItems = useAddJournalItems();
  const removeItem = useRemoveJournalItem();
  const updateMeal = useUpdateJournalMeal();
  const deleteMeal = useDeleteJournalMeal();

  useEffect(() => {
    setNote(meal?.note ?? '');
  }, [meal?.note]);

  const ensureMeal = async (): Promise<JournalMeal> => {
    if (meal) return meal;
    return getOrCreateMeal.mutateAsync({ date, slotType, slotName: slotName ?? undefined });
  };

  const handleAddProduct = async (productId: string) => {
    try {
      const target = await ensureMeal();
      await addItems.mutateAsync({ mealId: target.id, items: [{ productId }] });
    } catch {
      toast.error("L'ingrédient n'a pas été ajouté");
    }
  };

  const handleAddFromRecipe = async (picked: PickedIngredient[]) => {
    if (picked.length === 0) return;
    try {
      const target = await ensureMeal();
      await addItems.mutateAsync({
        mealId: target.id,
        items: picked.map((p) => ({ productId: p.productId, sourceRecipeId: p.sourceRecipeId })),
      });
      toast.success(`${picked.length} ingrédient${picked.length > 1 ? 's' : ''} ajouté${picked.length > 1 ? 's' : ''}`);
    } catch {
      toast.error("Erreur lors de l'ajout des ingrédients");
    }
  };

  const handleScoreChange = async (score: JournalScore | null) => {
    try {
      const target = await ensureMeal();
      await updateMeal.mutateAsync({ id: target.id, score });
    } catch {
      toast.error("Erreur lors de l'enregistrement du score");
    }
  };

  const handleNoteBlur = async () => {
    const trimmed = note.trim();
    if (trimmed === (meal?.note ?? '')) return;
    if (!meal && !trimmed) return;
    try {
      const target = await ensureMeal();
      await updateMeal.mutateAsync({ id: target.id, note: trimmed || null });
    } catch {
      toast.error("Erreur lors de l'enregistrement de la note");
    }
  };

  const handleDelete = () => {
    if (!meal) return;
    deleteMeal.mutate(meal.id, {
      onSuccess: () => {
        toast.success(slotType === 'custom' ? 'Créneau supprimé' : 'Repas vidé');
      },
      onError: () => {
        toast.error('Erreur lors de la suppression');
      },
    });
  };

  const items = meal?.journal_meal_items ?? [];
  const isCustom = slotType === 'custom';

  return (
    <section className="flex flex-col gap-2.5 rounded-[18px] bg-card px-3.5 pb-3.5 pt-2 md:px-4 md:pb-4">
      <div className="flex items-center">
        <h2 className="min-w-0 flex-1 truncate text-lg">{slotLabel(slotType, slotName)}</h2>
        {meal && (
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            aria-label={isCustom ? 'Supprimer le créneau' : 'Vider le repas'}
            onClick={() => setIsDeleteDialogOpen(true)}
          >
            <Trash2 />
          </Button>
        )}
        <MealScorePicker
          value={meal?.score ?? null}
          onChange={handleScoreChange}
          disabled={updateMeal.isPending || getOrCreateMeal.isPending}
        />
      </div>

      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <span
              key={item.id}
              title={item.recipes ? `Recette : ${item.recipes.title}` : undefined}
              className="flex h-[34px] items-center rounded-full bg-secondary pl-3 text-sm font-medium text-deep"
            >
              {item.shopping_products?.name ?? 'Produit inconnu'}
              <button
                type="button"
                aria-label={`Retirer ${item.shopping_products?.name ?? "l'ingrédient"}`}
                onClick={() => removeItem.mutate(item.id, { onError: () => toast.error("L'ingrédient n'a pas été retiré") })}
                className="grid h-[34px] w-8 place-items-center"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <ProductField label="Ajouter un ingrédient" onPick={({ product }) => handleAddProduct(product.id)} inputClassName="border-input">
        <Button variant="secondary" size="icon" aria-label="Ajouter depuis une recette" title="Ajouter depuis une recette" className="flex-none" onClick={() => setIsRecipeDialogOpen(true)}>
          <ChefHat />
        </Button>
      </ProductField>

      <Textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={handleNoteBlur}
        aria-label={`Note, ${slotLabel(slotType, slotName)}`}
        placeholder="Note (symptômes, remarques)"
        rows={1}
        className="min-h-11 resize-none"
      />

      <RecipeIngredientsPanel
        open={isRecipeDialogOpen}
        onClose={() => setIsRecipeDialogOpen(false)}
        presentProductIds={items.map((item) => item.product_id)}
        isSaving={addItems.isPending}
        onConfirm={handleAddFromRecipe}
      />
      <ConfirmDialog
        open={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title={isCustom ? 'Supprimer le créneau ?' : 'Vider le repas ?'}
        message="Les ingrédients, le score et la note de ce repas seront supprimés."
        action={isCustom ? 'Supprimer' : 'Vider'}
      />
    </section>
  );
};

export default MealSlotCard;
