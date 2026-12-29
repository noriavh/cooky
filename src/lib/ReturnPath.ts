export class ReturnPath {
  constructor(private readonly requested: string | null) {}

  Value(): string {
    const path = this.requested ?? '/';
    return this.IsInternal(path) ? path : '/';
  }

  LoginPath(): string {
    return this.Value() === '/' ? '/auth' : `/auth?next=${encodeURIComponent(this.Value())}`;
  }

  private IsInternal(path: string): boolean {
    return path.startsWith('/') && new URL(path, window.location.origin).origin === window.location.origin;
  }
}
