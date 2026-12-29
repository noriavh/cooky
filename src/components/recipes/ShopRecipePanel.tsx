import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Panel from '@/components/common/Panel';
import BaseChoices from '@/components/shopping/BaseChoices';
import NeededProductList from '@/components/shopping/NeededProductList';
import { Button } from '@/components/ui/button';
import { NeededBases } from '@/domain/NeededBases';
import { NeededIngredients } from '@/domain/NeededIngredients';
import type { RecipeServing } from '@/domain/RecipeServing';
import type { Recipe } from '@/domain/Rows';
import { ShoppingPick } from '@/domain/ShoppingPick';
import { useBoughtBases } from '@/hooks/useBoughtBases';
import { useAisles } from '@/hooks/useReferences';
import { useAddToShopping } from '@/hooks/useShopping';
import { showFailure } from '@/lib/failure';

interface ShopRecipePanelProps {
  recipe: Recipe;
  serving: RecipeServing;
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
}

const ShopRecipePanel = ({ recipe, serving, open, onClose, onAdded }: ShopRecipePanelProps) => {
  const navigate = useNavigate();
  const addToShopping = useAddToShopping();
  const { data: aisles = [] } = useAisles();
  const [choices, setChoices] = useState<Record<string, boolean>>({});
  const [bought, chooseBase] = useBoughtBases();
  const bases = new NeededBases([{ recipe, factor: serving.Factor() }], bought);
  const needed = new NeededIngredients(bases.Lines(), aisles).Aisles();
  const pick = new ShoppingPick(needed, choices);
  const count = pick.Count();
  const words = `${count} ingrédient${count > 1 ? 's' : ''}`;

  useEffect(() => {
    if (open) setChoices({});
  }, [open]);

  const add = () => {
    const excluded = pick.Excluded();
    const items = bases
      .Lines()
      .filter(({ product }) => !excluded.includes(product.id))
      .map(({ product, quantity, unit }) => ({ product_id: product.id, quantity, unit_id: unit?.id ?? null }));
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
    <Panel open={open} onClose={onClose} title={`Aux courses, pour ${serving.ShortLabel()}`}>
      <NeededProductList aisles={needed} pick={pick} onPick={(id, isPicked) => setChoices({ ...choices, [id]: isPicked })}>
        <BaseChoices title="Tu fais tes bases, ou tu les achètes ?" bases={bases.Choices()} onChoose={chooseBase} />
      </NeededProductList>
      <Button size="lg" className="mt-3.5 flex-none" disabled={count === 0 || addToShopping.isPending} onClick={add}>
        Ajouter {count > 0 && words}
      </Button>
    </Panel>
  );
};

export default ShopRecipePanel;
