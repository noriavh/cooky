import { NormalizedText } from "../shared/NormalizedText.ts";

export class CatalogEntry {
  constructor(
    private readonly id: string,
    private readonly name: string,
    private readonly alias: string,
  ) {}

  Id(): string {
    return this.id;
  }

  Name(): string {
    return this.name;
  }

  Label(): string {
    return this.alias && this.alias !== this.name ? `${this.name} (${this.alias})` : this.name;
  }

  Matches(name: string): boolean {
    return new NormalizedText(this.name).Equals(name) || (this.alias !== "" && new NormalizedText(this.alias).Equals(name));
  }
}
