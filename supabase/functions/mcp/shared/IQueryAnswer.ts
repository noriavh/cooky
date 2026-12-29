export interface IQueryAnswer {
  readonly data: unknown;
  readonly error: { readonly code: string; readonly message: string } | null;
}
