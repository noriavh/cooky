import PageHeader from '@/components/layout/PageHeader';
import SortableRows from '@/components/recipes/SortableRows';
import { useAisles, useSaveAisleFood, useSaveAisleOrder } from '@/hooks/useReferences';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';

const FoodSwitch = ({ name, isFood, onChange }: { name: string; isFood: boolean; onChange: (isFood: boolean) => void }) => (
  <button
    type="button"
    role="switch"
    aria-checked={isFood}
    aria-label={`${name}, rayon alimentaire`}
    onClick={() => onChange(!isFood)}
    className="grid h-11 w-[84px] flex-none place-items-center"
  >
    <span className={cn('flex h-[26px] w-[44px] items-center rounded-full p-[3px] transition-colors', isFood ? 'justify-end bg-primary' : 'justify-start bg-[#B9C6BC]')}>
      <span className="h-5 w-5 rounded-full bg-white" />
    </span>
  </button>
);

const Aisles = () => {
  const { data: aisles = [] } = useAisles();
  const saveOrder = useSaveAisleOrder();
  const saveFood = useSaveAisleFood();

  return (
    <>
      <PageHeader title="Mes rayons" />
      <div className="max-w-[560px] px-4 pb-6 pt-2 md:px-7 md:pt-4">
        <p className="mb-3 text-muted-foreground">L'ordre de ton magasin. La liste de courses le suit, pour vous deux. Les recettes ne prennent que des produits d'un rayon alimentaire.</p>
        <div className="rounded-[18px] bg-card px-2 py-1 [&>div:first-of-type]:border-t-0">
          <p className="flex justify-end pt-1.5 text-[12.5px] text-muted-foreground"><span className="w-[84px] text-center">Alimentaire</span></p>
          <SortableRows
            rows={aisles.map((aisle) => ({ key: aisle.id, aisle }))}
            onChange={(rows) => saveOrder.mutate(rows.map((row) => row.aisle), { onError: showFailure("L'ordre n'a pas été enregistré") })}
            label={(row) => row.aisle.name}
          >
            {(row, index) => (
              <>
                <span className="w-9 flex-none text-center font-display text-lg font-bold text-primary">{index + 1}</span>
                <span className="flex min-h-10 flex-1 items-center font-medium">{row.aisle.name}</span>
                <FoodSwitch
                  name={row.aisle.name}
                  isFood={row.aisle.is_food}
                  onChange={(isFood) => saveFood.mutate({ id: row.aisle.id, isFood }, { onError: showFailure("Le rayon n'a pas été modifié") })}
                />
              </>
            )}
          </SortableRows>
        </div>
      </div>
    </>
  );
};

export default Aisles;
