interface INamedUnit {
  id: string;
  name: string;
  abbreviation: string | null;
}

export class ProductEntry {
  constructor(
    private readonly text: string,
    private readonly units: INamedUnit[],
  ) {}

  Quantity(): number | undefined {
    const found: RegExpMatchArray | null = this.Leading();
    if (!found) return undefined;
    const written: string = found[1].replace(',', '.');
    const [top, bottom]: string[] = written.split('/');
    return bottom ? Number(top) / Number(bottom) : Number(written);
  }

  UnitId(): string | undefined {
    return this.Unit()?.id;
  }

  ProductName(): string {
    const rest: string = this.Rest();
    const name: string = this.Unit() ? rest.slice(rest.split(/\s+/)[0].length) : rest;
    return name.trim().replace(/^(de\s+|d['’]\s*)/i, '').trim();
  }

  NewProductName(): string {
    const name: string = this.ProductName();
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  private Leading(): RegExpMatchArray | null {
    return this.text.trim().match(/^(\d+(?:[.,/]\d+)?)\s*(.*)$/);
  }

  private Rest(): string {
    return this.Leading()?.[2] ?? this.text.trim();
  }

  private Unit(): INamedUnit | undefined {
    const words: string[] = this.Rest().split(/\s+/);
    if (!this.Leading() || words.length < 2) return undefined;
    return this.units.find((unit) => this.Spellings(unit).includes(this.Plain(words[0])));
  }

  private Spellings(unit: INamedUnit): string[] {
    const spellings: string[] = [unit.name, unit.abbreviation ?? unit.name].map((word) => this.Plain(word));
    return [...spellings, ...spellings.map((word) => `${word}s`)];
  }

  private Plain(word: string): string {
    return word
      .toLowerCase()
      .replace(/\./g, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }
}
