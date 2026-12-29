import type { ReactNode, SelectHTMLAttributes } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className="group flex h-11 flex-none items-center md:h-9">
    <span
      className={cn(
        'rounded-full px-3 py-[7px] text-[13.5px] font-medium leading-[1.3] transition-colors md:px-[13px] md:text-sm',
        on ? 'bg-primary text-primary-foreground' : 'bg-muted group-hover:bg-secondary',
      )}
    >
      {children}
    </span>
  </button>
);

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  wrapperClassName?: string;
}

export const SelectField = ({ label, className, wrapperClassName, children, ...props }: SelectFieldProps) => (
  <span className={cn('relative flex items-center', wrapperClassName)}>
    <select aria-label={label} className={cn('field h-11 cursor-pointer appearance-none truncate pl-3 pr-8', className)} {...props}>
      {children}
    </select>
    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2 h-4 w-4 text-muted-foreground" />
  </span>
);

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
  className?: string;
}

export const Segmented = <T extends string>({ label, value, options, onChange, className }: SegmentedProps<T>) => (
  <div role="group" aria-label={label} className={cn('flex h-10 items-center rounded-[13px] bg-muted px-[3px]', className)}>
    {options.map(([key, text]) => (
      <button
        key={key}
        type="button"
        aria-pressed={key === value}
        onClick={() => onChange(key)}
        className={cn(
          'relative h-[34px] flex-1 whitespace-nowrap rounded-[10px] px-2.5 text-[13.5px] font-semibold transition-colors after:absolute after:-inset-y-1.5 after:inset-x-0 md:px-[13px] md:text-sm',
          key === value ? 'bg-card text-deep' : 'text-[#4A5A51] hover:text-deep',
        )}
      >
        {text}
      </button>
    ))}
  </div>
);

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  autoFocus?: boolean;
}

export const SearchField = ({ label, value, onChange, className, autoFocus }: SearchFieldProps) => (
  <label
    className={cn(
      'flex h-11 min-w-0 items-center gap-2.5 rounded-[14px] border border-border bg-card px-3 text-muted-foreground focus-within:border-primary',
      className,
    )}
  >
    <Search className="h-[18px] w-[18px] flex-none" />
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      value={value}
      autoFocus={autoFocus}
      onFocus={(event) => autoFocus && event.target.select()}
      onChange={(event) => onChange(event.target.value)}
      className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-[#5A6B60]"
    />
  </label>
);

export const FormField = ({ label, className, children }: { label: string; className?: string; children: ReactNode }) => (
  <div className={cn('flex flex-col gap-1.5', className)}>
    <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
    {children}
  </div>
);

export const EmptyState = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="flex flex-col items-center gap-3 px-3 py-14 text-center md:py-20">
    <p className="font-semibold md:text-[17px]">{title}</p>
    {children}
  </div>
);
