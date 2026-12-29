import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ComposedRecipe } from '@/domain/ComposedRecipe';
import type { Recipe } from '@/domain/Rows';
import { cn } from '@/lib/utils';

export interface PickedIngredient {
  productId: string;
  sourceRecipeId: string;
}

interface IngredientChecklistProps {
  recipe: Recipe;
  presentProductIds: string[];
  isSaving: boolean;
  onConfirm: (picked: PickedIngredient[]) => void;
}

const IngredientChecklist = ({ recipe, presentProductIds, isSaving, onConfirm }: IngredientChecklistProps) => {
  const [excluded, setExcluded] = useState<string[]>([]);
  const isPresent = (productId: string) => presentProductIds.includes(productId);
  const products = [...new Map(new ComposedRecipe(recipe).Ingredients().map((row) => [row.product_id, row.shopping_products])).values()];
  const picked = products.filter(({ id }) => !isPresent(id) && !excluded.includes(id));
  const toggle = (id: string) => setExcluded(excluded.includes(id) ? excluded.filter((other) => other !== id) : [...excluded, id]);

  if (products.length === 0) return <p className="py-6 text-center text-muted-foreground">Cette recette n'a pas d'ingrédients.</p>;

  return (
    <>
      <div className="min-h-0 overflow-y-auto">
        {products.map(({ id, name }) => {
          const present = isPresent(id);
          return (
            <label key={id} className={cn('flex min-h-11 items-center gap-3 border-t border-line', present ? 'text-muted-foreground' : 'cursor-pointer')}>
              <input type="checkbox" className="round-check" disabled={present} checked={present || !excluded.includes(id)} onChange={() => toggle(id)} />
              <span className="min-w-0 flex-1 truncate">{name}</span>
              {present && <span className="flex-none text-[13px]">déjà noté</span>}
            </label>
          );
        })}
      </div>
      <Button
        size="lg"
        className="mt-3.5 flex-none"
        disabled={picked.length === 0 || isSaving}
        onClick={() => onConfirm(picked.map(({ id }) => ({ productId: id, sourceRecipeId: recipe.id })))}
      >
        Ajouter {picked.length > 0 && `${picked.length} ingrédient${picked.length > 1 ? 's' : ''}`}
      </Button>
    </>
  );
};

export default IngredientChecklist;
