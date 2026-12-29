export interface CatalogRow {
  readonly id: string;
  readonly name: string;
  readonly is_food?: boolean;
  readonly abbreviation?: string | null;
}
