export class NormalizedText {
  constructor(private readonly text: string) {}

  Value(): string {
    return this.text
      .toLowerCase()
      .replace(/œ/g, "oe")
      .replace(/æ/g, "ae")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  Includes(other: string): boolean {
    return this.Value().includes(new NormalizedText(other).Value());
  }

  Equals(other: string): boolean {
    return this.Value() === new NormalizedText(other).Value();
  }
}
