import type { ReactNode } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Keyed {
  key: string;
}

interface SortableRowsProps<T extends Keyed> {
  rows: T[];
  onChange: (rows: T[]) => void;
  label: (row: T, index: number) => string;
  children: (row: T, index: number) => ReactNode;
  className?: string;
}

const Row = ({ id, label, className, children }: { id: string; label: string; className?: string; children: ReactNode }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('flex items-center border-t border-line py-[3px]', isDragging && 'relative z-10 rounded-xl bg-accent shadow-lg', className)}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Déplacer ${label}`}
        className="grid h-9 w-6 flex-none cursor-grab touch-none place-items-center text-[#7F9186] active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      {children}
    </div>
  );
};

const SortableRows = <T extends Keyed>({ rows, onChange, label, children, className }: SortableRowsProps<T>) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const move = ({ active, over }: DragEndEvent) => {
    if (!over || over.id === active.id) return;
    const from = rows.findIndex((row) => row.key === active.id);
    const to = rows.findIndex((row) => row.key === over.id);
    onChange(arrayMove(rows, from, to));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={move}>
      <SortableContext items={rows.map((row) => row.key)} strategy={verticalListSortingStrategy}>
        {rows.map((row, index) => (
          <Row key={row.key} id={row.key} label={label(row, index)} className={className}>
            {children(row, index)}
          </Row>
        ))}
      </SortableContext>
    </DndContext>
  );
};

export default SortableRows;
