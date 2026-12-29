import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import type { RecipePart } from '@/domain/ComposedRecipe';
import { NumberedSteps } from '@/domain/NumberedSteps';
import { Quantity } from '@/domain/Quantity';
import type { Ingredient, Step } from '@/domain/Rows';
import { cn } from '@/lib/utils';

const Ingredients = ({ ingredients, factor, isBase }: { ingredients: Ingredient[]; factor: number; isBase: boolean }) => (
  <ul>
    {ingredients.map((ingredient) => (
      <li key={ingredient.id} className={cn('flex gap-3 border-t py-[8.5px]', isBase ? 'border-[#D0DEC8]' : 'border-border')}>
        <span className="w-[72px] flex-none font-semibold tabular-nums text-primary">
          {new Quantity(ingredient.quantity, ingredient.units?.abbreviation ?? ingredient.units?.name ?? null).Scaled(factor).Label()}
        </span>
        <span className="min-w-0">{ingredient.shopping_products.name}</span>
      </li>
    ))}
  </ul>
);

const Steps = ({ steps }: { steps: Step[] }) => (
  <ol className="flex flex-col gap-3.5 md:gap-3">
    {new NumberedSteps(steps).All().map(({ step, number }) =>
      step.is_title ? (
        <li key={step.id} className="pt-0.5 [&:not(:first-child)]:mt-1.5">
          <h4 className="font-display text-[16.5px] font-bold leading-tight tracking-tight">{step.content}</h4>
        </li>
      ) : (
        <li key={step.id} className="flex gap-3 md:gap-3.5">
          <span className="min-w-[22px] flex-none font-display text-xl font-bold leading-[1.1] text-primary">{number}</span>
          <span className="max-w-[68ch] whitespace-pre-line text-pretty leading-[1.48]">{step.content}</span>
        </li>
      ),
    )}
  </ol>
);

const BaseBlock = ({ part, children }: { part: RecipePart; children: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <section className="rounded-[16px] bg-accent px-3.5 py-1.5">
      <div className="flex items-center gap-1">
        <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2.5 text-left">
          <ChevronDown className={cn('h-[18px] w-[18px] flex-none transition-transform', !isOpen && '-rotate-90')} />
          <span className="min-w-0 leading-tight">
            <h3 className="text-[17px] text-deep">{part.title}</h3>
            <span className="block text-[13px] text-muted-foreground">Base, {part.amount}</span>
          </span>
        </button>
        <Link to={`/recipes/${part.baseId}`} aria-label={`Voir la recette ${part.title}`} className="-mr-2.5 grid h-11 w-11 flex-none place-items-center rounded-xl text-primary hover:bg-secondary">
          <ArrowUpRight className="h-[18px] w-[18px]" />
        </Link>
      </div>
      {isOpen && <div className="pb-1.5">{children}</div>}
    </section>
  );
};

interface RecipePartsProps {
  parts: RecipePart[];
  content: 'ingredients' | 'steps';
}

const RecipeParts = ({ parts, content }: RecipePartsProps) => {
  const filled = parts.filter((part) => part[content].length > 0);
  const inside = (part: RecipePart) =>
    content === 'steps' ? <Steps steps={part.steps} /> : <Ingredients ingredients={part.ingredients} factor={part.factor} isBase={part.baseId !== null} />;
  if (filled.every((part) => part.baseId === null)) return <>{filled.map((part) => <div key={part.key}>{inside(part)}</div>)}</>;
  return (
    <div className="flex flex-col gap-2.5">
      {filled.map((part) =>
        part.baseId ? (
          <BaseBlock key={part.key} part={part}>{inside(part)}</BaseBlock>
        ) : (
          <section key={part.key} className="px-3.5 pb-1 pt-2">
            <h3 className="mb-2.5 text-[17px]">{part.title}</h3>
            {inside(part)}
          </section>
        ),
      )}
    </div>
  );
};

export default RecipeParts;
