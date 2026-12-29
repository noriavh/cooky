import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Ellipsis, ListChecks, Star, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import ActionMenu from '@/components/common/ActionMenu';
import type { MenuAction } from '@/components/common/ActionMenu';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { EmptyState, Segmented } from '@/components/common/Controls';
import { ShoppingCookie } from '@/components/common/Mascot';
import PageHeader from '@/components/layout/PageHeader';
import ProductField from '@/components/products/ProductField';
import type { PickedProduct } from '@/components/products/ProductField';
import ShoppingControls from '@/components/shopping/ShoppingControls';
import { Button } from '@/components/ui/button';
import { BiteMarks } from '@/domain/BiteMarks';
import { Quantity } from '@/domain/Quantity';
import type { ShoppingItem } from '@/domain/Rows';
import { ShoppingAisles } from '@/domain/ShoppingAisles';
import { useIsMobile } from '@/hooks/use-mobile';
import { useProducts } from '@/hooks/useProducts';
import { useAisles } from '@/hooks/useReferences';
import { useAddToShopping, useChangeShoppingItem, useRemoveShoppingItems, useShoppingList } from '@/hooks/useShopping';
import { useStoredState } from '@/hooks/useStoredState';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';

type Mode = 'shop' | 'edit';

const Shopping = () => {
  const isMobile = useIsMobile();
  const { data: items = [], isLoading, isError } = useShoppingList();
  const { data: aisles = [] } = useAisles();
  const { data: products = [] } = useProducts();
  const addItems = useAddToShopping();
  const changeItem = useChangeShoppingItem();
  const removeItems = useRemoveShoppingItems();
  const [mode, setMode] = useStoredState<Mode>(localStorage, 'cooky.shopping', 'shop');
  const [isBoughtShown, setIsBoughtShown] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const list = new ShoppingAisles(items, aisles);
  const groups = list.ToBuy();
  const bought = list.Bought();
  const isEditing = mode === 'edit' || !isMobile;

  const check = (item: ShoppingItem) =>
    changeItem.mutate({ id: item.id, checked: !item.checked }, { onError: showFailure(`« ${item.shopping_products.name} » n'a pas été modifié`) });

  const add = ({ product, quantity, unitId }: PickedProduct) =>
    addItems.mutate([{ product_id: product.id, quantity: quantity ?? 1, unit_id: unitId }], { onError: showFailure(`« ${product.name} » n'a pas été ajouté`) });

  const remove = (item: ShoppingItem) =>
    removeItems.mutate([item.id], {
      onSuccess: () =>
        toast(`« ${item.shopping_products.name} » retiré`, {
          action: { label: 'Annuler', onClick: () => addItems.mutate([{ product_id: item.product_id, quantity: item.quantity, unit_id: item.unit_id }], { onError: showFailure(`« ${item.shopping_products.name} » n'a pas été remis`) }) },
        }),
      onError: showFailure(`« ${item.shopping_products.name} » n'a pas été retiré`),
    });

  const addEssentials = () => {
    const listed = items.filter((item) => !item.checked).map((item) => item.product_id);
    const essentials = products.filter((product) => product.essential_products);
    const missing = essentials.filter((product) => !listed.includes(product.id));
    if (essentials.length === 0) return toast('Aucun essentiel. Marque des produits d’une étoile dans Produits.');
    if (missing.length === 0) return toast('Tous tes essentiels sont déjà dans la liste.');
    addItems.mutate(
      missing.map((product) => ({ product_id: product.id, quantity: 1, unit_id: product.unit_id })),
      {
        onSuccess: () => toast.success(`${missing.length} essentiel${missing.length > 1 ? 's' : ''} ajouté${missing.length > 1 ? 's' : ''}`),
        onError: showFailure("Les essentiels n'ont pas été ajoutés"),
      },
    );
  };

  const actions: MenuAction[] = [
    { icon: Star, label: 'Ajouter mes essentiels', onSelect: addEssentials },
    { icon: ListChecks, label: 'Retirer les cochés', disabled: bought.length === 0, onSelect: () => removeItems.mutate(bought.map((item) => item.id), { onError: showFailure('La liste est restée telle quelle') }) },
    { icon: Trash2, label: 'Vider la liste', danger: true, disabled: items.length === 0, onSelect: () => setIsClearing(true) },
  ];

  const row = (item: ShoppingItem) => {
    const name = item.shopping_products.name;
    const checkbox = <input type="checkbox" className="round-check" checked={item.checked} onChange={() => check(item)} aria-label={name} />;
    if (!isEditing) {
      return (
        <label key={item.id} className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-border">
          {checkbox}
          <span className="min-w-0 flex-1 truncate">{name}</span>
          <span className="whitespace-nowrap text-sm font-semibold text-muted-foreground">
            {new Quantity(item.quantity, item.units?.abbreviation ?? item.units?.name ?? null).Label()}
          </span>
        </label>
      );
    }
    return (
      <div key={item.id} className="flex min-h-[50px] items-center border-b border-border md:min-h-0 md:border-b-0 md:border-t md:border-line">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 pr-1.5 md:h-[46px]">
          <span className="hidden md:block">{checkbox}</span>
          <span className="min-w-0 text-[14.5px] leading-tight [overflow-wrap:anywhere] md:truncate md:text-[15px]">{name}</span>
        </label>
        <ShoppingControls item={item} />
        <button
          type="button"
          aria-label={`Retirer ${name}`}
          onClick={() => remove(item)}
          className="-mr-2.5 grid h-11 w-[34px] flex-none place-items-center rounded-[9px] text-destructive hover:bg-accent md:mr-0 md:h-9 md:w-8 md:text-muted-foreground"
        >
          <Trash2 className="h-[17px] w-[17px] md:hidden" />
          <X className="hidden h-4 w-4 md:block" />
        </button>
      </div>
    );
  };

  const boughtRows = bought.map((item) => (
    <label key={item.id} className="flex h-11 cursor-pointer items-center gap-3 text-muted-foreground md:h-10">
      <input type="checkbox" className="round-check" checked onChange={() => check(item)} aria-label={item.shopping_products.name} />
      <span className="truncate line-through">{item.shopping_products.name}</span>
    </label>
  ));

  return (
    <>
      <header className="sticky top-0 z-10 flex flex-col gap-1 bg-background pb-1.5 md:static md:gap-4 md:pb-4">
        <PageHeader
          title="Courses"
          detail={isMobile || items.length === 0 ? '' : new BiteMarks(bought.length, items.length).Label()}
          mark={<ShoppingCookie size={isMobile ? 34 : 44} done={bought.length} total={items.length} />}
        >
          <Segmented label="Mode de la liste" value={mode} options={[['shop', 'Magasin'], ['edit', 'Éditer']]} onChange={setMode} className="md:hidden" />
          <div className="ml-auto hidden flex-wrap gap-1 md:flex">
            {actions.map(({ icon: Icon, label, onSelect, danger, disabled }) => (
              <Button key={label} variant={danger ? 'danger' : 'ghost'} className="px-3 text-[14.5px]" disabled={disabled} onClick={onSelect}>
                <Icon />
                {label}
              </Button>
            ))}
          </div>
        </PageHeader>
        <div className="flex items-center gap-0.5 pl-4 pr-1.5 md:px-7">
          <ProductField label="Ajouter un produit" placeholder={isMobile ? 'Ajouter un produit' : 'Ajouter un produit, par exemple 2 L lait'} onPick={add} className="flex-1 md:max-w-[560px]" />
          <span className="md:hidden">
            <ActionMenu
              trigger={
                <Button variant="ghost" size="icon" aria-label="Autres actions">
                  <Ellipsis className="!size-5" />
                </Button>
              }
              actions={actions}
            />
          </span>
        </div>
      </header>

      <div className="px-4 pb-4 md:px-7">
        <div className="md:gap-6 xl:columns-2">
          {groups.map((group) => (
            <section key={group.id} className="md:mb-4 md:break-inside-avoid md:rounded-[18px] md:bg-card md:pb-1.5 md:pl-[18px] md:pr-2.5 md:pt-3">
              <h2 className={cn('sticky top-[102px] z-[5] bg-background pb-[3px] pt-[9px] font-sans text-[13px] font-semibold tracking-normal text-primary', 'md:static md:mb-1 md:bg-transparent md:p-0 md:text-sm')}>
                {group.name}
              </h2>
              {group.items.map(row)}
            </section>
          ))}
          {bought.length > 0 && (
            <section className="mt-2.5 md:mt-0 md:break-inside-avoid md:rounded-[18px] md:bg-muted md:px-[18px] md:pb-1.5 md:pt-3">
              <h2 className="mb-1 hidden font-sans text-sm font-semibold tracking-normal md:block">Dans le panier ({bought.length})</h2>
              <button
                type="button"
                aria-expanded={isBoughtShown}
                onClick={() => setIsBoughtShown(!isBoughtShown)}
                className="flex h-11 w-full items-center justify-between rounded-[13px] bg-muted px-3 text-sm font-semibold md:hidden"
              >
                Dans le panier ({bought.length} sur {items.length})
                <ChevronDown className={cn('h-[18px] w-[18px] transition-transform', isBoughtShown && 'rotate-180')} />
              </button>
              <div className={cn(!isBoughtShown && 'max-md:hidden')}>{boughtRows}</div>
            </section>
          )}
        </div>
        {isError && items.length === 0 && <EmptyState title="La liste n'a pas pu être chargée" />}
        {!isLoading && !isError && items.length === 0 && (
          <EmptyState title="La liste est vide">
            <p className="max-w-xs text-sm text-muted-foreground">Ajoute un produit, tes essentiels, ou les ingrédients de la semaine.</p>
            <Button asChild variant="secondary">
              <Link to="/week">Voir la semaine</Link>
            </Button>
          </EmptyState>
        )}
      </div>

      <ConfirmDialog
        open={isClearing}
        onClose={() => setIsClearing(false)}
        onConfirm={() => removeItems.mutate(items.map((item) => item.id), { onError: showFailure("La liste n'a pas été vidée") })}
        title="Vider la liste ?"
        message={`Les ${items.length} articles sont retirés pour vous deux.`}
        action="Vider"
      />
    </>
  );
};

export default Shopping;
