export class ProductAisle {
  constructor(
    private readonly name: string,
    private readonly isFood: boolean,
  ) {}

  Name(): string {
    return this.name;
  }

  IsFood(): boolean {
    return this.isFood;
  }
}
