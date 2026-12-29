export interface MealRow {
  readonly date?: string;
  readonly choice?: string | null;
  readonly custom_text: string | null;
  readonly shopped_at: string | null;
  readonly recipes: { readonly id: string; readonly title: string } | null;
}
