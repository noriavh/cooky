export interface PlannedRecipeRow {
  readonly id: string;
  readonly title: string;
  readonly recipe_bases: {
    readonly base: { readonly id: string; readonly title: string; readonly ready_product: { readonly name: string } | null };
  }[];
}
