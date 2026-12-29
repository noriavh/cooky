export interface MealInput {
  readonly date: string;
  readonly recipe_id?: string;
  readonly quick_choice?: string;
  readonly text?: string;
  readonly empty?: true;
}
