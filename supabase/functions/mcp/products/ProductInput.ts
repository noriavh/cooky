export interface ProductInput {
  readonly name?: string;
  readonly aisle?: string;
  readonly default_unit?: string | null;
  readonly always_at_home?: boolean;
}
