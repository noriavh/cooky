export class LastPlace {
  constructor(
    private readonly storage: Pick<Storage, 'getItem' | 'setItem'>,
    private readonly now: Date,
  ) {}

  Path(): string {
    const [time, path = '']: string[] = (this.storage.getItem('cooky.place') ?? '').split(' ');
    if (this.IsScreen(path)) return path;
    return this.IsRecipe(path) && this.IsRecent(Number(time)) ? path : '/recipes';
  }

  Keep(path: string): void {
    if (this.IsScreen(path) || this.IsRecipe(path)) this.storage.setItem('cooky.place', `${this.now.getTime()} ${path}`);
  }

  private IsScreen(path: string): boolean {
    return ['/recipes', '/week', '/shopping', '/products', '/journal', '/aisles'].includes(path);
  }

  private IsRecipe(path: string): boolean {
    return /^\/recipes\/[0-9a-f-]{36}$/.test(path);
  }

  private IsRecent(time: number): boolean {
    const hours: number = (this.now.getTime() - time) / (60 * 60 * 1000);
    return hours < 4;
  }
}
