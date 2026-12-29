import { X } from 'lucide-react';
import QuantityField from '@/components/common/QuantityField';
import { RecipeYield } from '@/domain/RecipeYield';
import type { BaseRecipe, Recipe } from '@/domain/Rows';
import BaseField from './BaseField';
import SortableRows from './SortableRows';

export interface BaseRow {
  key: string;
  base: BaseRecipe;
  quantity: number;
}

interface BasesEditorProps {
  rows: BaseRow[];
  recipes: Recipe[];
  onChange: (rows: BaseRow[]) => void;
}

const BasesEditor = ({ rows, recipes, onChange }: BasesEditorProps) => {
  const available = recipes.filter((recipe) => recipe.recipe_bases.length === 0 && !rows.some((row) => row.base.id === recipe.id));

  return (
    <section className="min-w-0 rounded-[18px] bg-card py-3.5 pl-2 pr-2 md:pl-2.5 md:pr-3">
      <div className="px-2 pb-2 md:flex md:items-baseline md:gap-2">
        <h2 className="text-xl">Bases</h2>
        <span className="text-sm text-muted-foreground">préparées dans cet ordre, avant la recette</span>
      </div>
      <SortableRows rows={rows} onChange={onChange} label={(row) => row.base.title}>
        {(row, index) => {
          const given = new RecipeYield(row.base);
          return (
            <>
              <span className="min-w-6 flex-none font-display text-lg font-bold leading-tight text-primary">{index + 1}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1.5 md:flex-row md:items-center md:gap-4">
                <span className="min-w-0 leading-tight md:w-[330px]">
                  <span className="block font-semibold">{row.base.title}</span>
                  <span className="block text-[13px] text-muted-foreground">
                    Donne {given.Label(given.Amount())}
                    {row.base.ready_product && ' · existe tout fait'}
                  </span>
                </span>
                <span className="flex items-center gap-2 text-[14.5px]">
                  <span className="text-sm text-muted-foreground">Il en faut</span>
                  <QuantityField
                    label={`Quantité, ${row.base.title}`}
                    value={row.quantity}
                    onCommit={(quantity) => quantity && onChange(rows.map((other) => (other.key === row.key ? { ...other, quantity } : other)))}
                    className="field h-10 w-[64px] flex-none px-1 text-center font-semibold"
                  />
                  <span className="min-w-0">{given.UnitFor(row.quantity)}</span>
                </span>
              </div>
              <button
                type="button"
                aria-label={`Retirer ${row.base.title}`}
                onClick={() => onChange(rows.filter((other) => other.key !== row.key))}
                className="grid h-10 w-9 flex-none place-items-center rounded-[10px] text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          );
        }}
      </SortableRows>
      <BaseField
        recipes={available}
        onPick={(base) => onChange([...rows, { key: base.id, base, quantity: new RecipeYield(base).Amount() }])}
        className="ml-2 mr-1 mt-2 md:ml-6 md:max-w-[460px]"
      />
    </section>
  );
};

export default BasesEditor;
