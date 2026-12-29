import { NormalizedText } from "./NormalizedText.ts";

export class SingularWords {
  private readonly linkingWords = ["des", "les", "aux", "une", "avec", "sans", "pour"];

  constructor(private readonly text: string) {}

  Values(): string[] {
    return new NormalizedText(this.text).Value().split(/[^a-z0-9]+/).filter(Boolean).map((word) => this.Singular(word));
  }

  Equals(other: string): boolean {
    const words = this.Values();
    return words.length > 0 && words.join(" ") === new SingularWords(other).Values().join(" ");
  }

  Includes(other: string): boolean {
    const searched = new SingularWords(other).Values();
    const words = this.Values();
    return searched.length > 0 && searched.every((word) => words.includes(word));
  }

  SharedCount(other: string): number {
    const words = this.Values();
    return new Set(new SingularWords(other).Values().filter((word) => this.IsMeaningful(word) && words.includes(word))).size;
  }

  private Singular(word: string): string {
    return word.length > 3 ? word.replace(/[sx]$/, "") : word;
  }

  private IsMeaningful(word: string): boolean {
    return word.length > 2 && !this.linkingWords.includes(word);
  }
}
