import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface MenuAction {
  icon: LucideIcon;
  label: string;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}

const ActionMenu = ({ trigger, actions }: { trigger: ReactNode; actions: MenuAction[] }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
    <DropdownMenuContent align="end" sideOffset={6} className="min-w-[224px] rounded-[14px] border-0 p-1.5 shadow-[0_10px_30px_rgba(18,34,25,.22)]">
      {actions.map(({ icon: Icon, label, onSelect, danger, disabled }) => (
        <DropdownMenuItem
          key={label}
          disabled={disabled}
          onSelect={onSelect}
          className={cn(
            'h-[46px] cursor-pointer gap-[11px] rounded-[10px] px-3 text-[14.5px] font-medium focus:bg-accent',
            danger && 'text-destructive focus:bg-destructive/10 focus:text-destructive',
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
          {label}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

export default ActionMenu;
