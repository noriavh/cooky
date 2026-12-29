import { Minus, Plus } from 'lucide-react';
import { SelectField } from '@/components/common/Controls';
import QuantityField from '@/components/common/QuantityField';
import { Quantity } from '@/domain/Quantity';
import type { ShoppingItem } from '@/domain/Rows';
import { useUnits } from '@/hooks/useReferences';
import { useChangeShoppingItem } from '@/hooks/useShopping';
import { showFailure } from '@/lib/failure';

const ShoppingControls = ({ item }: { item: ShoppingItem }) => {
  const { data: units = [] } = useUnits();
  const changeItem = useChangeShoppingItem();
  const name = item.shopping_products.name;
  const quantity = new Quantity(item.quantity);

  const change = (part: { quantity?: number; unit_id?: string | null }) =>
    changeItem.mutate({ id: item.id, ...part }, { onError: showFailure(`« ${name} » n'a pas été modifié`, 'Il est déjà dans la liste avec cette unité.') });

  const button = 'grid h-10 w-[33px] flex-none place-items-center rounded-[10px] text-primary hover:bg-accent md:h-[34px] md:w-8';

  return (
    <>
      <div className="flex flex-none items-center rounded-[11px] border border-border bg-card">
        <button type="button" aria-label={`Diminuer ${name}`} className={button} onClick={() => change({ quantity: quantity.Decreased() })}>
          <Minus className="h-4 w-4" />
        </button>
        <QuantityField
          label={`Quantité, ${name}`}
          value={item.quantity}
          onCommit={(amount) => amount && change({ quantity: amount })}
          className="h-10 w-9 bg-transparent text-center text-[14.5px] font-semibold tabular-nums outline-none md:h-[34px] md:w-11"
        />
        <button type="button" aria-label={`Augmenter ${name}`} className={button} onClick={() => change({ quantity: quantity.Increased() })}>
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <SelectField
        label={`Unité, ${name}`}
        value={item.unit_id ?? ''}
        onChange={(event) => change({ unit_id: event.target.value || null })}
        wrapperClassName="ml-1.5 flex-none"
        className="h-[42px] w-[76px] pl-2 pr-4 !text-[13px] md:h-9 md:w-[82px]"
      >
        <option value="">–</option>
        {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.abbreviation ?? unit.name}</option>)}
      </SelectField>
    </>
  );
};

export default ShoppingControls;
