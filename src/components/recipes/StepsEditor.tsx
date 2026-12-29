import { useLayoutEffect, useRef } from 'react';
import { Plus, X } from 'lucide-react';
import SortableRows from './SortableRows';

export interface StepRow {
  key: string;
  text: string;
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

const StepsEditor = ({ rows, onChange }: { rows: StepRow[]; onChange: (rows: StepRow[]) => void }) => (
  <section className="min-w-0 rounded-[18px] bg-card py-3.5 pl-2 pr-2 md:pl-2.5 md:pr-3">
    <div className="flex items-baseline gap-2 px-2 pb-2">
      <h2 className="text-xl">Préparation</h2>
      <span className="text-sm text-muted-foreground">{rows.length > 0 && `${rows.length} étape${rows.length > 1 ? 's' : ''}`}</span>
    </div>
    <SortableRows rows={rows} onChange={onChange} label={(_row, index) => `l'étape ${index + 1}`} className="items-start">
      {(row, index) => (
        <>
          <span className="min-w-6 flex-none pt-[7px] font-display text-lg font-bold leading-tight text-primary">{index + 1}</span>
          <StepText
            label={`Étape ${index + 1}`}
            value={row.text}
            onChange={(text) => onChange(rows.map((other) => (other.key === row.key ? { ...other, text } : other)))}
          />
          <button
            type="button"
            aria-label={`Retirer l'étape ${index + 1}`}
            onClick={() => onChange(rows.filter((other) => other.key !== row.key))}
            className="grid h-9 w-9 flex-none place-items-center rounded-[10px] text-muted-foreground hover:bg-accent"
          >
            <X className="h-4 w-4" />
          </button>
        </>
      )}
    </SortableRows>
    <button
      type="button"
      onClick={() => onChange([...rows, { key: crypto.randomUUID(), text: '' }])}
      className="ml-2 mt-2 flex h-11 items-center gap-2 rounded-[11px] border border-dashed pl-3 pr-4 font-semibold text-primary [border-color:hsl(var(--dashed))] hover:bg-accent md:ml-6"
    >
      <Plus className="h-[18px] w-[18px]" />
      Ajouter une étape
    </button>
  </section>
);

export default StepsEditor;
