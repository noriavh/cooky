import { useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { SelectField } from '@/components/common/Controls';
import QuantityField from '@/components/common/QuantityField';
import ProductField from '@/components/products/ProductField';
import type { PickedProduct } from '@/components/products/ProductField';
import ProductPanel from '@/components/products/ProductPanel';
import type { ProductSummary } from '@/domain/Rows';
import { useUnits } from '@/hooks/useReferences';
import SortableRows from './SortableRows';

export interface IngredientRow {
  key: string;
  product: ProductSummary;
  quantity: number | null;
  unitId: string | null;
}

const IngredientsEditor = ({ rows, onChange }: { rows: IngredientRow[]; onChange: (rows: IngredientRow[]) => void }) => {
  const { data: units = [] } = useUnits();
  const [swapped, setSwapped] = useState<string | null>(null);

  const change = (key: string, part: Partial<IngredientRow>) => onChange(rows.map((row) => (row.key === key ? { ...row, ...part } : row)));
  const add = ({ product, quantity, unitId }: PickedProduct) => onChange([...rows, { key: crypto.randomUUID(), product, quantity, unitId }]);

  return (
    <section className="min-w-0 rounded-[18px] bg-card py-3.5 pl-2 pr-2 md:pl-2.5 md:pr-3">
      <div className="flex items-baseline gap-2 px-2 pb-2">
        <h2 className="text-xl">Ingrédients</h2>
        <span className="text-sm text-muted-foreground">{rows.length || ''}</span>
      </div>
      <SortableRows rows={rows} onChange={onChange} label={(row) => row.product.name}>
        {(row) => (
          <>
            <QuantityField
              label={`Quantité, ${row.product.name}`}
              placeholder="Qté"
              value={row.quantity}
              onCommit={(quantity) => change(row.key, { quantity })}
              className="field h-10 w-[52px] flex-none px-1 text-center font-semibold md:h-[38px] md:w-[58px]"
            />
            <SelectField
              label={`Unité, ${row.product.name}`}
              value={row.unitId ?? ''}
              onChange={(event) => change(row.key, { unitId: event.target.value || null })}
              wrapperClassName="mx-1.5 flex-none"
              className="h-10 w-[74px] pl-2.5 pr-5 text-sm md:h-[38px] md:w-[78px]"
            >
              <option value="">–</option>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>{unit.abbreviation ?? unit.name}</option>
              ))}
            </SelectField>
            <button
              type="button"
              aria-label={`${row.product.name}, changer de produit`}
              onClick={() => setSwapped(row.key)}
              className="field flex h-10 min-w-0 flex-1 items-center justify-between gap-1.5 pl-2.5 pr-2 text-left hover:bg-accent md:h-[38px]"
            >
              <span className="truncate">{row.product.name}</span>
              <ChevronDown className="h-3.5 w-3.5 flex-none text-muted-foreground" />
            </button>
            <button
              type="button"
              aria-label={`Retirer ${row.product.name}`}
              onClick={() => onChange(rows.filter((other) => other.key !== row.key))}
              className="grid h-10 w-9 flex-none place-items-center rounded-[10px] text-muted-foreground hover:bg-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        )}
      </SortableRows>
      <ProductField
        label="Ajouter un ingrédient"
        placeholder="Ajouter, par ex. 200 g farine"
        onPick={add}
        foodOnly
        className="ml-2 mr-1 mt-2 md:ml-6"
        inputClassName="rounded-[11px] border-dashed text-primary [border-color:hsl(var(--dashed))]"
      />
      <ProductPanel
        mode={swapped === null ? null : 'find'}
        title="Changer de produit"
        foodOnly
        onClose={() => setSwapped(null)}
        onPick={(product) => {
          if (swapped) change(swapped, { product });
          setSwapped(null);
        }}
      />
    </section>
  );
};

export default IngredientsEditor;
