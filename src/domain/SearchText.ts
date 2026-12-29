export class SearchText {
  constructor(private readonly text: string) {}

  Key(): string {
    const words: string[] = this.Plain().split(/\s+/);
    return words.map((word) => (word.length > 3 ? word.replace(/[sx]$/, '') : word)).join(' ');
  }

  IsEmpty(): boolean {
    return this.text.trim() === '';
  }

  IsWithin(other: string): boolean {
    return new SearchText(other).Key().includes(this.Key());
  }

  Starts(other: string): boolean {
    return new SearchText(other).Key().startsWith(this.Key());
  }

  Names(other: string): boolean {
    return new SearchText(other).Key() === this.Key();
  }

  private Plain(): string {
    return this.text
      .trim()
      .toLowerCase()
      .replace(/œ/g, 'oe')
      .replace(/æ/g, 'ae')
      .replace(/[’']/g, "'")
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }
}
