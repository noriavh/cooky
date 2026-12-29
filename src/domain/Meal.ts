export type QuickChoice = 'parents' | 'amis' | 'boulot' | 'sortir';

export type SlotKey = string;

export interface Meal {
  recipe_id: string | null;
  choice: string | null;
  custom_text: string | null;
}

export class WeekSlots {
  private readonly lunch: SlotKey = 'lunch';

  constructor(
    private readonly days: string[],
    private readonly filled: SlotKey[],
  ) {}

  Keys(): SlotKey[] {
    return [this.lunch, ...this.days];
  }

  FirstEmpty(): SlotKey | undefined {
    return this.Keys().find((key) => !this.filled.includes(key));
  }

  EmptyAfter(current: SlotKey): SlotKey | undefined {
    const keys: SlotKey[] = this.Keys();
    const at: number = keys.indexOf(current);
    const following: SlotKey[] = [...keys.slice(at + 1), ...keys.slice(0, at)];
    return following.find((key) => !this.filled.includes(key));
  }
}
