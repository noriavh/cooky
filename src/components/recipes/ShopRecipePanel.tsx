import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Panel from '@/components/common/Panel';
import NeededProductList from '@/components/shopping/NeededProductList';
import { Button } from '@/components/ui/button';
import { NeededIngredients } from '@/domain/NeededIngredients';
import type { Recipe } from '@/domain/Rows';
import { ShoppingPick } from '@/domain/ShoppingPick';
import { useAisles } from '@/hooks/useReferences';
import { useAddToShopping } from '@/hooks/useShopping';
import { showFailure } from '@/lib/failure';

interface ShopRecipePanelProps {
  recipe: Recipe;
  servings: number;
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
}

const ShopRecipePanel = ({ recipe, servings, open, onClose, onAdded }: ShopRecipePanelProps) => {
  const navigate = useNavigate();
  const addToShopping = useAddToShopping();
  const { data: aisles = [] } = useAisles();
  const [choices, setChoices] = useState<Record<string, boolean>>({});
  const needed = new NeededIngredients([{ recipe, servings }], aisles).Aisles();
  const pick = new ShoppingPick(needed, choices);
  const count = pick.Count();
  const words = `${count} ingrédient${count > 1 ? 's' : ''}`;

  useEffect(() => {
    if (open) setChoices({});
  }, [open]);

  const add = () => {
    const excluded = pick.Excluded();
    const items = recipe.ingredients
      .filter(({ product_id }) => !excluded.includes(product_id))
      .map(({ product_id, quantity, unit_id }) => ({
        product_id,
        quantity: quantity === null ? null : (quantity * servings) / (recipe.servings || 4),
        unit_id,
      }));
    addToShopping.mutate(items, {
      onSuccess: () => {
        toast.success(`${words} dans les courses`, { action: { label: 'Voir', onClick: () => navigate('/shopping') } });
        onAdded();
        onClose();
      },
      onError: showFailure("Les ingrédients n'ont pas été ajoutés"),
    });
  };

  return (
    <Panel open={open} onClose={onClose} title={`Aux courses, pour ${servings}`}>
      <NeededProductList aisles={needed} pick={pick} onPick={(id, isPicked) => setChoices({ ...choices, [id]: isPicked })} />
      <Button size="lg" className="mt-3.5 flex-none" disabled={count === 0 || addToShopping.isPending} onClick={add}>
        Ajouter {count > 0 && words}
      </Button>
    </Panel>
  );
};

export default ShopRecipePanel;
