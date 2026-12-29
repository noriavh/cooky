export interface Bite {
  x: number;
  y: number;
  r: number;
}

export class BiteMarks {
  constructor(
    private readonly done: number,
    private readonly total: number,
  ) {}

  Visible(): Bite[] {
    if (this.total === 0) return [];
    const quarters: number = Math.min(4, Math.ceil((this.done / this.total) * 4));
    return this.All().slice(0, quarters * 2);
  }

  Label(): string {
    return this.total === 0 ? 'Liste vide' : `${this.done} sur ${this.total}`;
  }

  private All(): Bite[] {
    return [
      { x: 80, y: 16, r: 10 }, { x: 90, y: 31, r: 11 }, { x: 91, y: 74, r: 10 }, { x: 80, y: 87, r: 9 },
      { x: 15, y: 87, r: 10 }, { x: 7, y: 73, r: 9 }, { x: 11, y: 25, r: 9 }, { x: 22, y: 13, r: 9 },
    ];
  }
}
