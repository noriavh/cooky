import type { ReactNode } from 'react';
import type { NeededAisle } from '@/domain/NeededIngredients';
import type { ShoppingPick } from '@/domain/ShoppingPick';
import { cn } from '@/lib/utils';

interface NeededProductListProps {
  aisles: NeededAisle[];
  pick: ShoppingPick;
  onPick: (productId: string, isPicked: boolean) => void;
  children?: ReactNode;
}

const NeededProductList = ({ aisles, pick, onPick, children }: NeededProductListProps) => (
  <div className="min-h-0 overflow-y-auto">
    {children}
    <p className="text-sm text-muted-foreground">Décoche ce que tu as déjà. Ce qui est toujours à la maison l'est d'office.</p>
    {aisles.map((aisle) => (
      <section key={aisle.id} className="mt-3">
        <h3 className="pb-1 text-[13px] font-semibold text-primary">{aisle.name}</h3>
        {aisle.products.map((product) => {
          const isPicked = pick.IsPicked(product);
          return (
            <label key={product.id} className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-line">
              <input type="checkbox" className="round-check" checked={isPicked} onChange={() => onPick(product.id, !isPicked)} />
              <span className={cn('min-w-0 flex-1 truncate font-medium', !isPicked && 'text-muted-foreground line-through')}>{product.name}</span>
              <span className="flex-none text-sm text-muted-foreground">{product.amount}</span>
            </label>
          );
        })}
      </section>
    ))}
  </div>
);

export default NeededProductList;
