import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { SearchField } from '@/components/common/Controls';
import Panel from '@/components/common/Panel';
import RecipePhotoFrame from '@/components/recipes/RecipePhotoFrame';
import { Button } from '@/components/ui/button';
import { SearchText } from '@/domain/SearchText';
import { useRecipes } from '@/hooks/useRecipes';
import IngredientChecklist from './IngredientChecklist';
import type { PickedIngredient } from './IngredientChecklist';

interface RecipeIngredientsPanelProps {
  open: boolean;
  onClose: () => void;
  presentProductIds: string[];
  isSaving: boolean;
  onConfirm: (picked: PickedIngredient[]) => void;
}

const RecipeIngredientsPanel = ({ open, onClose, ...checklist }: RecipeIngredientsPanelProps) => {
  const { data: recipes = [] } = useRecipes();
  const [query, setQuery] = useState('');
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const searched = new SearchText(query);
  const recipe = recipes.find((other) => other.id === recipeId);

  const close = () => {
    setQuery('');
    setRecipeId(null);
    onClose();
  };

  return (
    <Panel open={open} onClose={close} title={recipe?.title ?? 'Depuis une recette'} tall>
      {recipe ? (
        <>
          <Button variant="ghost" className="-ml-3 mb-1 flex-none self-start" onClick={() => setRecipeId(null)}>
            <ArrowLeft />
            Autre recette
          </Button>
          <IngredientChecklist
            key={recipe.id}
            recipe={recipe}
            {...checklist}
            onConfirm={(picked) => {
              checklist.onConfirm(picked);
              close();
            }}
          />
        </>
      ) : (
        <>
          <SearchField label="Chercher une recette" value={query} onChange={setQuery} className="h-[46px] flex-none border-input" />
          <div className="mt-2 min-h-0 overflow-y-auto">
            {recipes
              .filter((other) => searched.IsEmpty() || searched.IsWithin(other.title))
              .map((other) => (
                <button key={other.id} type="button" onClick={() => setRecipeId(other.id)} className="flex min-h-[58px] w-full items-center gap-3 rounded-xl px-1 text-left hover:bg-accent">
                  <RecipePhotoFrame src={other.image_url} iconSize={20} className="h-12 w-12 flex-none rounded-[10px]" />
                  <span className="line-clamp-2 font-semibold leading-tight">{other.title}</span>
                </button>
              ))}
          </div>
        </>
      )}
    </Panel>
  );
};

export default RecipeIngredientsPanel;
