import { Segmented } from '@/components/common/Controls';
import type { NeededBase } from '@/domain/NeededBases';

interface BaseChoicesProps {
  title: string;
  bases: NeededBase[];
  onChoose: (baseId: string, isBought: boolean) => void;
}

const BaseChoices = ({ title, bases, onChoose }: BaseChoicesProps) => {
  if (bases.length === 0) return null;
  return (
    <section className="mb-2.5 rounded-[16px] bg-accent px-3.5 pb-1 pt-2.5">
      <h3 className="pb-2 text-[13px] font-semibold text-primary">{title}</h3>
      {bases.map((base) => (
        <div key={base.id} className="flex min-h-[58px] items-center gap-2.5 border-t border-[#D0DEC8] py-1.5">
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-[14.5px] font-semibold">{base.name}</span>
            <span className="block text-[13px] text-muted-foreground">{base.amount}</span>
          </span>
          <Segmented
            label={`${base.name}, maison ou ${base.product} acheté`}
            value={base.isBought ? 'bought' : 'home'}
            options={[['home', 'Maison'], ['bought', 'Acheté']]}
            onChange={(choice) => onChoose(base.id, choice === 'bought')}
            className="flex-none bg-[#D5E2CC]"
          />
        </div>
      ))}
    </section>
  );
};

export default BaseChoices;
