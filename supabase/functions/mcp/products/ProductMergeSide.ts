export interface ProductMergeSide {
  readonly id: string;
  readonly name: string;
  readonly scope: string;
  readonly aisle: string | null;
  readonly default_unit: string | null;
}
