export class Duration {
  constructor(private readonly minutes: number) {}

  IsKnown(): boolean {
    return this.minutes > 0;
  }

  Label(): string {
    if (this.minutes < 60) return `${this.minutes} min`;
    const rest: number = this.minutes % 60;
    const hours: string = `${Math.floor(this.minutes / 60)} h`;
    return rest === 0 ? hours : `${hours} ${String(rest).padStart(2, '0')}`;
  }
}
