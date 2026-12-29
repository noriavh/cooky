export interface ProductRow {
  readonly id: string;
  readonly name: string;
  readonly aisle_id: string | null;
  readonly unit_id: string | null;
  readonly aisles: { readonly name: string } | null;
  readonly units: { readonly name: string } | null;
}
