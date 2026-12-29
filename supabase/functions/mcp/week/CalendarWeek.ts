export class CalendarWeek {
  constructor(private readonly date: string) {}

  Monday(): string {
    const day = new Date(`${this.date}T00:00:00Z`).getUTCDay();
    return this.Shifted(this.date, -((day + 6) % 7));
  }

  Days(): string[] {
    const monday = this.Monday();
    return [0, 1, 2, 3, 4, 5, 6].map((offset) => this.Shifted(monday, offset));
  }

  private Shifted(date: string, days: number): string {
    return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  }
}
