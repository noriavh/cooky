import type { CatalogEntry } from "./CatalogEntry.ts";

export class CatalogList {
  constructor(
    private readonly label: string,
    private readonly entries: CatalogEntry[],
  ) {}

  IdOf(name: string): string {
    const entry = this.entries.find((candidate) => candidate.Matches(name));
    if (!entry) throw new Error(`${this.label} « ${name} » inconnu(e). Valeurs possibles : ${this.Labels().join(", ")}`);
    return entry.Id();
  }

  NameOf(id: string | null): string | null {
    return this.entries.find((candidate) => candidate.Id() === id)?.Name() ?? null;
  }

  Labels(): string[] {
    return this.entries.map((entry) => entry.Label());
  }
}
