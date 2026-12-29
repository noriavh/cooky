import { useMemo, useState } from 'react';
import { Leaf, Plus, Star } from 'lucide-react';
import { Chip, EmptyState, SearchField, SelectField } from '@/components/common/Controls';
import PageHeader from '@/components/layout/PageHeader';
import MergePanel from '@/components/products/MergePanel';
import ProductSheet from '@/components/products/ProductSheet';
import { Button } from '@/components/ui/button';
import type { Product } from '@/domain/Rows';
import { SearchText } from '@/domain/SearchText';
import { Seasons } from '@/domain/Seasons';
import { useProducts, useToggleEssential } from '@/hooks/useProducts';
import { useAisles } from '@/hooks/useReferences';
import { useStoredState } from '@/hooks/useStoredState';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';

type Show = 'all' | 'essential' | 'home' | 'season';

const Products = () => {
  const { data: products = [], isLoading, isError } = useProducts();
  const { data: aisles = [] } = useAisles();
  const toggleEssential = useToggleEssential();
  const [query, setQuery] = useState('');
  const [show, setShow] = useStoredState<Show>(sessionStorage, 'cooky.products', 'all');
  const [aisleId, setAisleId] = useState('');
  const [edited, setEdited] = useState<Product | null>(null);
  const [newName, setNewName] = useState<string | null>(null);
  const [merged, setMerged] = useState<Product | null>(null);

  const inSeason = useMemo(() => {
    const seasons = new Seasons(products, new Date().getMonth() + 1);
    return new Set(products.filter((product) => seasons.IsProductInSeason(product.id)).map((product) => product.id));
  }, [products]);

  const searched = new SearchText(query);
  const shown = products.filter(
    (product) =>
      (searched.IsEmpty() || searched.IsWithin(product.name)) &&
      (show !== 'essential' || product.essential_products) &&
      (show !== 'home' || product.is_always_home) &&
      (show !== 'season' || inSeason.has(product.id)) &&
      (!aisleId || product.aisle_id === aisleId),
  );
  const groups = aisles
    .map((aisle) => ({ ...aisle, products: shown.filter((product) => product.aisle_id === aisle.id) }))
    .filter((group) => group.products.length > 0);

  const toggle = (product: Product) =>
    toggleEssential.mutate({ product, essential: !product.essential_products }, { onError: showFailure(`« ${product.name} » n'a pas été modifié`) });

  const aisleSelect = (className: string) => (
    <SelectField label="Rayon" value={aisleId} onChange={(event) => setAisleId(event.target.value)} wrapperClassName="flex-none" className={cn('w-auto rounded-full pl-3.5 text-sm font-medium', aisleId ? 'border-primary' : 'border-input', className)}>
      <option value="">Tous les rayons</option>
      {aisles.map((aisle) => <option key={aisle.id} value={aisle.id}>{aisle.name}</option>)}
    </SelectField>
  );

  return (
    <>
      <header className="sticky top-0 z-10 flex flex-col gap-1 bg-background md:gap-3 md:pb-3">
        <PageHeader title="Produits" detail={products.length > 0 ? String(shown.length) : ''}>
          <SearchField label="Rechercher un produit" value={query} onChange={setQuery} className="ml-auto hidden max-w-[460px] flex-[1_1_260px] md:flex" />
          <Button variant="ghost" size="icon" aria-label="Nouveau produit" className="text-primary md:hidden" onClick={() => setNewName('')}>
            <Plus className="!size-6" />
          </Button>
          <Button className="hidden md:inline-flex" onClick={() => setNewName('')}>
            <Plus />
            Nouveau produit
          </Button>
        </PageHeader>
        <SearchField label="Rechercher un produit" value={query} onChange={setQuery} className="mx-4 md:hidden" />
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 md:gap-2 md:px-7">
          <Chip on={show === 'all'} onClick={() => setShow('all')}>Tout</Chip>
          <Chip on={show === 'essential'} onClick={() => setShow('essential')}>Essentiels</Chip>
          <Chip on={show === 'home'} onClick={() => setShow('home')}>À la maison</Chip>
          <Chip on={show === 'season'} onClick={() => setShow('season')}>De saison</Chip>
          {aisleSelect('h-[34px] md:h-9')}
        </div>
      </header>

      <div className="px-4 pb-4 md:px-7">
        {groups.map((group) => (
          <section key={group.id} className="pb-2 md:pb-4">
            <h2 className="pb-[3px] pt-[9px] font-sans text-[13px] font-semibold tracking-normal text-primary md:text-sm">{group.name}</h2>
            <div className="grid md:grid-cols-[repeat(auto-fill,minmax(280px,1fr))] md:gap-x-8">
              {group.products.map((product) => (
                <div key={product.id} className="flex min-w-0 items-center border-b border-border">
                  <button type="button" onClick={() => setEdited(product)} className="flex min-h-[46px] min-w-0 flex-1 items-center gap-2 text-left hover:text-primary">
                    <span className="truncate">{product.name}</span>
                    {inSeason.has(product.id) && <Leaf aria-label="De saison" className="h-3.5 w-3.5 flex-none text-matcha" />}
                    <span className="ml-auto flex-none pl-2 text-[13px] text-muted-foreground">{product.units?.abbreviation}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`${product.name}, essentiel`}
                    aria-pressed={!!product.essential_products}
                    onClick={() => toggle(product)}
                    className="-mr-3 grid h-11 w-11 flex-none place-items-center md:-mr-2"
                  >
                    <Star className={cn('h-[18px] w-[18px]', product.essential_products ? 'fill-honey text-honey-line' : 'text-input')} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
        {isError && <EmptyState title="Les produits n'ont pas pu être chargés" />}
        {!isLoading && !isError && shown.length === 0 && (
          <EmptyState title={query ? `Aucun produit « ${query} »` : 'Aucun produit ici'}>
            {query && (
              <Button variant="secondary" onClick={() => setNewName(query.charAt(0).toUpperCase() + query.slice(1))}>
                <Plus />
                Créer « {query} »
              </Button>
            )}
          </EmptyState>
        )}
      </div>

      {(edited || newName !== null) && (
        <ProductSheet
          key={edited?.id ?? 'new'}
          product={edited}
          initialName={newName ?? ''}
          onClose={() => {
            setEdited(null);
            setNewName(null);
          }}
          onMerge={(product) => {
            setEdited(null);
            setMerged(product);
          }}
        />
      )}
      {merged && <MergePanel product={merged} onClose={() => setMerged(null)} />}
    </>
  );
};

export default Products;
