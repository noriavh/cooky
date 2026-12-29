import PageHeader from '@/components/layout/PageHeader';
import SortableRows from '@/components/recipes/SortableRows';
import { useAisles, useSaveAisleOrder } from '@/hooks/useReferences';
import { showFailure } from '@/lib/failure';

const Aisles = () => {
  const { data: aisles = [] } = useAisles();
  const saveOrder = useSaveAisleOrder();

  return (
    <>
      <PageHeader title="Mes rayons" />
      <div className="max-w-[560px] px-4 pb-6 pt-2 md:px-7 md:pt-4">
        <p className="mb-3 text-muted-foreground">L'ordre de ton magasin. La liste de courses le suit, pour vous deux.</p>
        <div className="rounded-[18px] bg-card px-2 py-1 [&>div:first-of-type]:border-t-0">
          <SortableRows
            rows={aisles.map((aisle) => ({ key: aisle.id, aisle }))}
            onChange={(rows) => saveOrder.mutate(rows.map((row) => row.aisle), { onError: showFailure("L'ordre n'a pas été enregistré") })}
            label={(row) => row.aisle.name}
          >
            {(row, index) => (
              <>
                <span className="w-9 flex-none text-center font-display text-lg font-bold text-primary">{index + 1}</span>
                <span className="flex min-h-10 flex-1 items-center font-medium">{row.aisle.name}</span>
              </>
            )}
          </SortableRows>
        </div>
      </div>
    </>
  );
};

export default Aisles;
