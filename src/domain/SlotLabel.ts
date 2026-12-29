import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { SlotKey } from './Meal';

export class SlotLabel {
  constructor(private readonly slot: SlotKey) {}

  Long(): string {
    if (this.slot === 'lunch') return 'Midi de la semaine';
    const text: string = format(parseISO(this.slot), 'EEEE d', { locale: fr });
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  Initial(): string {
    return this.Long().charAt(0);
  }

  DayNumber(): string {
    return String(parseISO(this.slot).getDate());
  }
}
