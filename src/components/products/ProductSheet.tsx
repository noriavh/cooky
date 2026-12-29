import { useState } from 'react';
import { GitMerge, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { FormField, SelectField } from '@/components/common/Controls';
import Panel from '@/components/common/Panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Product } from '@/domain/Rows';
import { useCreateProduct, useDeleteProduct, useSaveProduct, useToggleEssential } from '@/hooks/useProducts';
import { useRecipes } from '@/hooks/useRecipes';
import { useAisles, useUnits } from '@/hooks/useReferences';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';
import AlwaysHomeField from './AlwaysHomeField';

const MONTHS = ['Janv.', 'Févr.', 'Mars', 'Avril', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

interface ProductSheetProps {
  product: Product | null;
  initialName?: string;
  onClose: () => void;
  onMerge: (product: Product) => void;
}

const ProductSheet = ({ product, initialName = '', onClose, onMerge }: ProductSheetProps) => {
  const { data: aisles = [] } = useAisles();
  const { data: units = [] } = useUnits();
  const { data: recipes = [] } = useRecipes();
  const createProduct = useCreateProduct();
  const saveProduct = useSaveProduct();
  const deleteProduct = useDeleteProduct();
  const toggleEssential = useToggleEssential();
  const [name, setName] = useState(product?.name ?? initialName);
  const [aisleId, setAisleId] = useState(product?.aisle_id ?? '');
  const [unitId, setUnitId] = useState(product?.unit_id ?? '');
  const [months, setMonths] = useState<number[]>(product?.product_seasons.map((season) => season.month) ?? []);
  const [isEssential, setIsEssential] = useState(!!product?.essential_products);
  const [isAlwaysHome, setIsAlwaysHome] = useState(product?.is_always_home ?? false);
  const [isDeleting, setIsDeleting] = useState(false);

  const uses = product ? recipes.filter((recipe) => recipe.ready_product_id === product.id || recipe.ingredients.some((row) => row.product_id === product.id)) : [];
  const isSaving = createProduct.isPending || saveProduct.isPending;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const draft = { name: name.trim(), aisle_id: aisleId, unit_id: unitId || null, is_always_home: isAlwaysHome };
    try {
      const saved = product ?? (await createProduct.mutateAsync(draft));
      await saveProduct.mutateAsync({ id: saved.id, draft, months });
      if (isEssential !== !!saved.essential_products) await toggleEssential.mutateAsync({ product: saved, essential: isEssential });
      toast.success(product ? 'Produit enregistré' : `« ${draft.name} » créé`);
      onClose();
    } catch (error) {
      showFailure("Le produit n'a pas été enregistré")(error);
    }
  };

  const remove = () =>
    product &&
    deleteProduct.mutate(product.id, {
      onSuccess: () => {
        toast.success(`« ${product.name} » supprimé`);
        onClose();
      },
      onError: showFailure("Le produit n'a pas été supprimé"),
    });

  return (
    <Panel open onClose={onClose} title={product ? 'Modifier le produit' : 'Nouveau produit'}>
      <form onSubmit={save} className="flex min-h-0 flex-col">
        <div className="-mx-1 flex min-h-0 flex-col gap-3 overflow-y-auto px-1 pb-1">
          <FormField label="Nom">
            <Input value={name} onChange={(event) => setName(event.target.value)} aria-label="Nom" required maxLength={80} autoFocus={!product} className="font-semibold" />
          </FormField>
          <div className="grid grid-cols-[1.6fr_1fr] gap-3">
            <FormField label="Rayon">
              <SelectField label="Rayon" value={aisleId} onChange={(event) => setAisleId(event.target.value)} required>
                <option value="">Choisir</option>
                {aisles.map((aisle) => <option key={aisle.id} value={aisle.id}>{aisle.name}</option>)}
              </SelectField>
            </FormField>
            <FormField label="Unité habituelle">
              <SelectField label="Unité habituelle" value={unitId} onChange={(event) => setUnitId(event.target.value)}>
                <option value="">Aucune</option>
                {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
              </SelectField>
            </FormField>
          </div>
          <button
            type="button"
            aria-pressed={isEssential}
            onClick={() => setIsEssential(!isEssential)}
            className={cn('flex h-12 items-center gap-3 rounded-[13px] px-3.5 text-left font-semibold', isEssential ? 'bg-honey text-honey-ink' : 'bg-muted')}
          >
            <Star className={cn('h-5 w-5', isEssential && 'fill-current')} />
            {isEssential ? 'Essentiel de la maison' : 'Marquer comme essentiel'}
          </button>
          <AlwaysHomeField checked={isAlwaysHome} onChange={setIsAlwaysHome} />
          <FormField label={months.length > 0 ? 'Mois de saison' : 'Mois de saison (aucun : disponible toute l’année)'}>
            <div className="grid grid-cols-6 gap-1.5">
              {MONTHS.map((month, index) => {
                const on = months.includes(index + 1);
                return (
                  <button
                    key={month}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setMonths(on ? months.filter((other) => other !== index + 1) : [...months, index + 1])}
                    className={cn('h-10 rounded-[11px] text-[13px] font-semibold', on ? 'bg-primary text-white' : 'bg-muted')}
                  >
                    {month}
                  </button>
                );
              })}
            </div>
          </FormField>
          {product && (
            <p className="text-sm text-muted-foreground">
              {uses.length === 0 ? 'Utilisé dans aucune recette.' : `Utilisé dans ${uses.length} recette${uses.length > 1 ? 's' : ''} : ${uses.slice(0, 4).map((recipe) => recipe.title).join(', ')}${uses.length > 4 ? '…' : ''}`}
            </p>
          )}
        </div>
        <div className="mt-3 flex flex-none items-center gap-1">
          {product && (
            <>
              <Button type="button" variant="danger" size="icon" aria-label="Supprimer le produit" onClick={() => setIsDeleting(true)}>
                <Trash2 />
              </Button>
              <Button type="button" variant="ghost" className="px-3" onClick={() => onMerge(product)}>
                <GitMerge />
                Fusionner
              </Button>
            </>
          )}
          <Button type="submit" size="lg" className="flex-1" disabled={!name.trim() || !aisleId || isSaving}>
            {product ? 'Enregistrer' : 'Créer'}
          </Button>
        </div>
      </form>
      <ConfirmDialog
        open={isDeleting}
        onClose={() => setIsDeleting(false)}
        onConfirm={remove}
        title={`Supprimer « ${product?.name ?? ''} » ?`}
        message={
          uses.length > 0
            ? `Il sert dans ${uses.length} recette${uses.length > 1 ? 's' : ''} : la suppression sera refusée. Utilise plutôt « Fusionner ».`
            : "Il disparaît aussi de la liste de courses, des essentiels et du journal. C'est définitif."
        }
        action="Supprimer"
      />
    </Panel>
  );
};

export default ProductSheet;
