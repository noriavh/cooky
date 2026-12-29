import { addDays, format, isSameMonth, parseISO, startOfWeek } from 'date-fns';
import { fr } from 'date-fns/locale';

export class PlanningWeek {
  constructor(private readonly start: string) {}

  Monday(): string {
    return this.start;
  }

  Days(): string[] {
    return [0, 1, 2, 3, 4, 5, 6].map((offset) => this.Shifted(offset));
  }

  Moved(weeks: number): PlanningWeek {
    return new PlanningWeek(this.Shifted(weeks * 7));
  }

  Label(): string {
    const first: Date = parseISO(this.start);
    const last: Date = addDays(first, 6);
    const opening: string = format(first, isSameMonth(first, last) ? 'd' : 'd MMM', { locale: fr });
    return `${opening} au ${format(last, 'd MMM', { locale: fr })}`;
  }

  private Shifted(days: number): string {
    return format(addDays(parseISO(this.start), days), 'yyyy-MM-dd');
  }
}

export class CurrentWeek {
  constructor(private readonly now: Date) {}

  Week(): PlanningWeek {
    return new PlanningWeek(format(startOfWeek(this.now, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
  }

  Today(): string {
    return format(this.now, 'yyyy-MM-dd');
  }
}
