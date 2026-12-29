import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { ProductChoice } from '@/domain/ProductChoice';
import { ProductEntry } from '@/domain/ProductEntry';
import type { Product } from '@/domain/Rows';
import { useProducts } from '@/hooks/useProducts';
import { useUnits } from '@/hooks/useReferences';
import { cn } from '@/lib/utils';
import NonFoodNotice from './NonFoodNotice';
import ProductPanel from './ProductPanel';

export interface PickedProduct {
  product: Product;
  quantity: number | null;
  unitId: string | null;
}

interface ProductFieldProps {
  label: string;
  placeholder?: string;
  onPick: (picked: PickedProduct) => void;
  foodOnly?: boolean;
  className?: string;
  inputClassName?: string;
  children?: ReactNode;
}

const ProductField = ({ label, placeholder, onPick, foodOnly = false, className, inputClassName, children }: ProductFieldProps) => {
  const { data: products = [] } = useProducts();
  const { data: units = [] } = useUnits();
  const [draft, setDraft] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const [newName, setNewName] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const entry = new ProductEntry(draft, units);
  const catalog = new ProductChoice(products, foodOnly);
  const name = entry.ProductName();
  const isSearching = name.length > 1;
  const suggestions = isSearching ? catalog.Matches(name, 5) : [];
  const canCreate = isSearching && !catalog.Named(name);
  const refused = isSearching ? catalog.Refused(name) : undefined;
  const optionCount = suggestions.length + (canCreate ? 1 : 0);

  const pick = (product: Product) => {
    const quantity = entry.Quantity() ?? null;
    onPick({ product, quantity, unitId: entry.UnitId() ?? (quantity === null ? null : product.unit_id) });
    setDraft('');
    setNewName(null);
    setIsOpen(false);
    setHighlighted(0);
    input.current?.focus();
  };

  const choose = (index: number) => {
    if (index < suggestions.length) pick(suggestions[index]);
    else if (canCreate) setNewName(entry.NewProductName());
  };

  const handleKey = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      choose(highlighted);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (optionCount === 0) return;
      event.preventDefault();
      setHighlighted((highlighted + (event.key === 'ArrowDown' ? 1 : optionCount - 1)) % optionCount);
    }
  };

  return (
    <div className={cn('relative flex gap-2', className)} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setIsOpen(false)}>
      <label
        className={cn(
          'flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[14px] border border-border bg-card px-3 text-muted-foreground focus-within:border-primary',
          inputClassName,
        )}
      >
        <Plus className="h-[19px] w-[19px] flex-none" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={isOpen && optionCount > 0}
          autoComplete="off"
          enterKeyHint="done"
          placeholder={placeholder ?? label}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setHighlighted(0);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKey}
          className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-[#5A6B60]"
        />
      </label>
      {children}
      {isOpen && (optionCount > 0 || refused) && (
        <div role="listbox" className="absolute inset-x-0 top-[calc(100%+6px)] z-20 rounded-[14px] bg-card p-1.5 shadow-[0_10px_30px_rgba(18,34,25,.22)]">
          {suggestions.map((product, index) => (
            <button
              key={product.id}
              type="button"
              role="option"
              aria-selected={index === highlighted}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(product)}
              className={cn(
                'flex h-11 w-full items-center justify-between gap-2.5 rounded-[9px] px-2.5 text-left hover:bg-accent',
                index === highlighted && 'bg-accent',
              )}
            >
              <span className="truncate font-semibold">{product.name}</span>
              <span className="flex-none text-[13px] text-muted-foreground">{product.aisles.name}</span>
            </button>
          ))}
          {refused && <NonFoodNotice product={refused} />}
          {canCreate && (
            <button
              type="button"
              role="option"
              aria-selected={highlighted === suggestions.length}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setNewName(entry.NewProductName())}
              className={cn(
                'flex min-h-11 w-full items-center gap-2 rounded-[9px] bg-secondary px-2.5 py-1 text-left font-semibold text-deep',
                highlighted === suggestions.length && 'outline outline-2 outline-primary',
              )}
            >
              <Plus className="h-[17px] w-[17px] flex-none" />
              Créer « {entry.NewProductName()} »
            </button>
          )}
        </div>
      )}
      <ProductPanel foodOnly={foodOnly} mode={newName === null ? null : 'new'} title="Nouveau produit" initialName={newName ?? ''} onClose={() => setNewName(null)} onPick={pick} />
    </div>
  );
};

export default ProductField;
