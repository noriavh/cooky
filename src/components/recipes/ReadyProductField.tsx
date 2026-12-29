import { Package, X } from 'lucide-react';
import { FormField, SelectField } from '@/components/common/Controls';
import QuantityField from '@/components/common/QuantityField';
import ProductField from '@/components/products/ProductField';
import type { ProductSummary } from '@/domain/Rows';
import { useUnits } from '@/hooks/useReferences';

export interface ReadyChoice {
  product: ProductSummary;
  quantity: number | null;
  unitId: string | null;
}

interface ReadyProductFieldProps {
  choice: ReadyChoice | null;
  given: string;
  onChange: (choice: ReadyChoice | null) => void;
}

const ReadyProductField = ({ choice, given, onChange }: ReadyProductFieldProps) => {
  const { data: units = [] } = useUnits();

  return (
    <FormField label="Produit tout fait" className="col-span-2 min-w-0">
      {choice ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-11 min-w-0 items-center gap-2 rounded-[13px] bg-secondary pl-3 font-semibold text-deep md:h-10">
            <Package className="h-4 w-4 flex-none" />
            <span className="truncate">{choice.product.name}</span>
            <button type="button" aria-label={`Ne plus lier ${choice.product.name}`} onClick={() => onChange(null)} className="grid h-11 w-9 flex-none place-items-center md:h-10">
              <X className="h-4 w-4" />
            </button>
          </span>
          <QuantityField
            label="Quantité du produit tout fait"
            placeholder="Qté"
            value={choice.quantity}
            onCommit={(quantity) => onChange({ ...choice, quantity: quantity || null })}
            className="field h-11 w-[58px] flex-none px-1 text-center font-semibold md:h-10"
          />
          <SelectField
            label="Unité du produit tout fait"
            value={choice.unitId ?? ''}
            onChange={(event) => onChange({ ...choice, unitId: event.target.value || null })}
            wrapperClassName="flex-none"
            className="w-[78px] pl-2.5 pr-5 text-sm md:h-10"
          >
            <option value="">–</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>{unit.abbreviation ?? unit.name}</option>
            ))}
          </SelectField>
          <span className="text-sm text-muted-foreground">pour {given}</span>
        </div>
      ) : (
        <ProductField
          label="Lier un produit"
          onPick={({ product, quantity, unitId }) => onChange({ product, quantity: quantity || 1, unitId })}
          foodOnly
          className="md:w-[250px]"
          inputClassName="rounded-[11px] border-dashed text-primary [border-color:hsl(var(--dashed))] md:h-10"
        />
      )}
    </FormField>
  );
};

export default ReadyProductField;
