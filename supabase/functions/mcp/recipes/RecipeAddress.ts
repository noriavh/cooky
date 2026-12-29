export class RecipeAddress {
  constructor(
    private readonly origin: string,
    private readonly recipeId: string,
  ) {}

  Page(): string {
    return `${this.origin}/recipes/${this.recipeId}`;
  }

  PhotoPage(): string {
    return `${this.Page()}/photo`;
  }
}
