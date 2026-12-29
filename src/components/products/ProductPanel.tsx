import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { FormField, SearchField, SelectField } from '@/components/common/Controls';
import Panel from '@/components/common/Panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProductChoice } from '@/domain/ProductChoice';
import type { Product } from '@/domain/Rows';
import { useCreateProduct, useProducts } from '@/hooks/useProducts';
import { useAisles } from '@/hooks/useReferences';
import { showFailure } from '@/lib/failure';
import AlwaysHomeField from './AlwaysHomeField';
import NonFoodNotice from './NonFoodNotice';

export type ProductPanelMode = 'find' | 'new';

interface ProductPanelProps {
  mode: ProductPanelMode | null;
  title: string;
  initialName?: string;
  foodOnly?: boolean;
  onClose: () => void;
  onPick: (product: Product) => void;
}

const capitalized = (name: string) => name.trim().charAt(0).toUpperCase() + name.trim().slice(1);

interface NewProductFormProps {
  name: string;
  foodOnly: boolean;
  onPick: (product: Product) => void;
}

const NewProductForm = ({ name: initialName, foodOnly, onPick }: NewProductFormProps) => {
  const { data: products = [] } = useProducts();
  const { data: aisles = [] } = useAisles();
  const createProduct = useCreateProduct();
  const [name, setName] = useState(initialName);
  const [aisleId, setAisleId] = useState('');
  const [isAlwaysHome, setIsAlwaysHome] = useState(false);
  const catalog = new ProductChoice(products, foodOnly);
  const known = catalog.Named(name);
  const refused = catalog.Refused(name);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (refused) return;
    if (known) return onPick(known);
    createProduct.mutate(
      { name: capitalized(name), aisle_id: aisleId, unit_id: null, is_always_home: isAlwaysHome },
      { onSuccess: onPick, onError: showFailure("Le produit n'a pas été créé") },
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <FormField label="Nom">
        <Input value={name} onChange={(event) => setName(event.target.value)} aria-label="Nom" className="font-semibold" maxLength={80} required />
      </FormField>
      {refused ? (
        <NonFoodNotice product={refused} />
      ) : known ? (
        <p className="text-sm text-muted-foreground">Ce produit existe déjà : « {known.name} ».</p>
      ) : (
        <>
          <FormField label="Rayon">
            <SelectField label="Rayon" value={aisleId} onChange={(event) => setAisleId(event.target.value)} required>
              <option value="">Choisir un rayon</option>
              {aisles.filter((aisle) => !foodOnly || aisle.is_food).map((aisle) => (
                <option key={aisle.id} value={aisle.id}>{aisle.name}</option>
              ))}
            </SelectField>
          </FormField>
          <AlwaysHomeField checked={isAlwaysHome} onChange={setIsAlwaysHome} />
        </>
      )}
      <Button type="submit" size="lg" className="mt-1" disabled={!name.trim() || !!refused || (!known && !aisleId) || createProduct.isPending}>
        {known ? 'Ajouter ce produit' : 'Créer et ajouter'}
      </Button>
    </form>
  );
};

const ProductPanel = ({ mode, title, initialName = '', foodOnly = false, onClose, onPick }: ProductPanelProps) => {
  const { data: products = [] } = useProducts();
  const [current, setCurrent] = useState<ProductPanelMode>('find');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!mode) return;
    setCurrent(mode);
    setQuery(initialName);
  }, [mode, initialName]);

  const catalog = new ProductChoice(products, foodOnly);
  const refused = catalog.Refused(query);
  const found = catalog.Matches(query, 8);
  const canCreate = query.trim().length > 1 && !catalog.Named(query);

  return (
    <Panel open={mode !== null} onClose={onClose} title={current === 'new' ? 'Nouveau produit' : title} tall={current === 'find'}>
      {current === 'new' ? (
        <NewProductForm key={query} name={capitalized(query)} foodOnly={foodOnly} onPick={onPick} />
      ) : (
        <div className="flex min-h-0 flex-col gap-2">
          <SearchField label="Chercher un produit" value={query} onChange={setQuery} autoFocus className="h-[46px] flex-none border-input" />
          <div className="min-h-0 overflow-y-auto">
            {found.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => onPick(product)}
                className="flex h-[46px] w-full items-center justify-between gap-2.5 rounded-[11px] px-2.5 text-left hover:bg-accent"
              >
                <span className="truncate font-semibold">{product.name}</span>
                <span className="flex-none text-[13px] text-muted-foreground">{product.aisles.name}</span>
              </button>
            ))}
            {refused && <NonFoodNotice product={refused} />}
            {canCreate && (
              <button
                type="button"
                onClick={() => setCurrent('new')}
                className="mt-1 flex min-h-[46px] w-full items-center gap-2 rounded-[11px] bg-secondary px-2.5 text-left font-semibold text-deep"
              >
                <Plus className="h-[17px] w-[17px] flex-none" />
                Créer « {capitalized(query)} »
              </button>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
};

export default ProductPanel;
