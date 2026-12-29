import { useLayoutEffect, useRef } from 'react';
import { Heading, Plus, X } from 'lucide-react';
import { NumberedSteps } from '@/domain/NumberedSteps';
import SortableRows from './SortableRows';

export interface StepRow {
  key: string;
  text: string;
  is_title: boolean;
}

const StepText = ({ label, value, onChange }: { label: string; value: string; onChange: (text: string) => void }) => {
  const area = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      if (!area.current) return;
      area.current.style.height = 'auto';
      area.current.style.height = `${area.current.scrollHeight + 2}px`;
    };
    fit();
    void document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [value]);
  return (
    <textarea
      ref={area}
      rows={1}
      aria-label={label}
      placeholder="Décris cette étape"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="min-w-0 flex-1 resize-none overflow-hidden rounded-[10px] border border-transparent bg-transparent px-2 py-1.5 leading-[1.45] hover:border-border focus:border-border focus:bg-card"
    />
  );
};

const StepsEditor = ({ rows, onChange }: { rows: StepRow[]; onChange: (rows: StepRow[]) => void }) => {
  const numbered = new NumberedSteps(rows);
  const total = numbered.Total();
  const numbers = numbered.All().map(({ number }) => number);
  const name = (row: StepRow, index: number) => (row.is_title ? `le titre ${row.text}` : `l'étape ${numbers[index]}`);
  const change = (key: string, text: string) => onChange(rows.map((other) => (other.key === key ? { ...other, text } : other)));
  const add = (is_title: boolean) => onChange([...rows, { key: crypto.randomUUID(), text: '', is_title }]);
  const addButton = 'flex h-11 items-center gap-2 rounded-[11px] border border-dashed pl-3 pr-4 font-semibold text-primary [border-color:hsl(var(--dashed))] hover:bg-accent';

  return (
    <section className="min-w-0 rounded-[18px] bg-card py-3.5 pl-2 pr-2 md:pl-2.5 md:pr-3">
      <div className="flex items-baseline gap-2 px-2 pb-2">
        <h2 className="text-xl">Préparation</h2>
        <span className="text-sm text-muted-foreground">{total > 0 && `${total} étape${total > 1 ? 's' : ''}`}</span>
      </div>
      <SortableRows rows={rows} onChange={onChange} label={name} className="items-start">
        {(row, index) => (
          <>
            {row.is_title ? (
              <input
                type="text"
                aria-label="Titre"
                placeholder="Titre, par ex. La veille"
                maxLength={120}
                value={row.text}
                onChange={(event) => change(row.key, event.target.value)}
                className="h-9 min-w-0 flex-1 rounded-[10px] border border-transparent bg-transparent px-1.5 font-display text-[17px] font-bold hover:border-border focus:border-border"
              />
            ) : (
              <>
                <span className="min-w-6 flex-none pt-[7px] font-display text-lg font-bold leading-tight text-primary">{numbers[index]}</span>
                <StepText label={`Étape ${numbers[index]}`} value={row.text} onChange={(text) => change(row.key, text)} />
              </>
            )}
            <button
              type="button"
              aria-label={`Retirer ${name(row, index)}`}
              onClick={() => onChange(rows.filter((other) => other.key !== row.key))}
              className="grid h-9 w-9 flex-none place-items-center rounded-[10px] text-muted-foreground hover:bg-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        )}
      </SortableRows>
      <div className="ml-2 mt-2 flex gap-2 md:ml-6">
        <button type="button" onClick={() => add(false)} className={addButton}>
          <Plus className="h-[18px] w-[18px]" />
          Une étape
        </button>
        <button type="button" onClick={() => add(true)} className={addButton}>
          <Heading className="h-4 w-4" />
          Un titre
        </button>
      </div>
    </section>
  );
};

export default StepsEditor;
