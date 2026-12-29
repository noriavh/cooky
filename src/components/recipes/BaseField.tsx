import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Labels } from '@/domain/Labels';
import type { Recipe } from '@/domain/Rows';
import { SearchText } from '@/domain/SearchText';
import { cn } from '@/lib/utils';

const labels = new Labels();

interface BaseFieldProps {
  recipes: Recipe[];
  onPick: (recipe: Recipe) => void;
  className?: string;
}

const BaseField = ({ recipes, onPick, className }: BaseFieldProps) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const searched = new SearchText(query);
  const rank = (recipe: Recipe) => (recipe.recipe_type === 'base' ? 0 : 1);
  const found = recipes
    .filter((recipe) => (searched.IsEmpty() ? rank(recipe) === 0 : searched.IsWithin(recipe.title)))
    .sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title, 'fr'))
    .slice(0, 6);

  const pick = (recipe: Recipe | undefined) => {
    if (!recipe) return;
    onPick(recipe);
    setQuery('');
    setHighlighted(0);
    setIsOpen(false);
    input.current?.focus();
  };

  const handleKey = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (isOpen) pick(found[highlighted]);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && found.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setHighlighted((highlighted + (event.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length);
    }
  };

  return (
    <div className={cn('relative', className)} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setIsOpen(false)}>
      <label className="flex h-11 items-center gap-2.5 rounded-[11px] border border-dashed bg-card px-3 text-primary [border-color:hsl(var(--dashed))] focus-within:border-primary">
        <Plus className="h-[19px] w-[19px] flex-none" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label="Ajouter une base"
          aria-expanded={isOpen && found.length > 0}
          autoComplete="off"
          enterKeyHint="done"
          placeholder="Ajouter une base, par ex. pesto"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlighted(0);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKey}
          className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-[#5A6B60]"
        />
      </label>
      {isOpen && (found.length > 0 || !searched.IsEmpty()) && (
        <div role="listbox" className="absolute inset-x-0 top-[calc(100%+6px)] z-20 rounded-[14px] bg-card p-1.5 shadow-[0_10px_30px_rgba(18,34,25,.22)]">
          {found.map((recipe, index) => (
            <button
              key={recipe.id}
              type="button"
              role="option"
              aria-selected={index === highlighted}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(recipe)}
              className={cn('flex h-11 w-full items-center justify-between gap-2.5 rounded-[9px] px-2.5 text-left hover:bg-accent', index === highlighted && 'bg-accent')}
            >
              <span className="truncate font-semibold">{recipe.title}</span>
              <span className="flex-none text-[13px] text-muted-foreground">{labels.RecipeTypes().find(([type]) => type === recipe.recipe_type)?.[1]}</span>
            </button>
          ))}
          {found.length === 0 && (
            <p className="px-2.5 py-2 text-sm text-muted-foreground">Aucune recette de ce nom. Crée-la d'abord, avec le type « Base ».</p>
          )}
        </div>
      )}
    </div>
  );
};

export default BaseField;
