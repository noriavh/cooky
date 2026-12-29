export interface ProductRow {
  readonly id: string;
  readonly name: string;
  readonly user_id: string | null;
  readonly family_id: string | null;
  readonly aisle_id: string | null;
  readonly unit_id: string | null;
  readonly aisles: { readonly name: string } | null;
  readonly units: { readonly name: string } | null;
}
