import type { ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  tall?: boolean;
  className?: string;
}

/** Monte du bas sur téléphone, s'ouvre au centre sur grand écran. */
const Panel = ({ open, onClose, title, children, tall = false, className }: PanelProps) => (
  <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-deep/45 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          'fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-[20px] bg-card px-4 pb-[max(1.1rem,env(safe-area-inset-bottom))] pt-3 shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out',
          'max-md:data-[state=closed]:slide-out-to-bottom max-md:data-[state=open]:slide-in-from-bottom',
          'md:inset-x-auto md:bottom-auto md:left-1/2 md:top-[12vh] md:max-h-[76vh] md:w-[440px] md:-translate-x-1/2 md:rounded-[18px] md:px-5 md:pb-5 md:data-[state=closed]:fade-out-0 md:data-[state=open]:fade-in-0',
          tall && 'max-md:top-10 max-md:max-h-none',
          className,
        )}
      >
        <div className="mb-1 flex flex-none items-center justify-between">
          <DialogPrimitive.Title className="text-xl">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Close aria-label="Fermer" className="-mr-2.5 grid h-11 w-11 place-items-center rounded-xl hover:bg-accent">
            <X className="h-5 w-5" />
          </DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);

export default Panel;
