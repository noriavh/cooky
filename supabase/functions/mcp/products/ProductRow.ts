export interface ProductRow {
  readonly id: string;
  readonly name: string;
  readonly unit_id: string | null;
  readonly aisles: { readonly name: string; readonly is_food: boolean };
  readonly units: { readonly name: string } | null;
}
