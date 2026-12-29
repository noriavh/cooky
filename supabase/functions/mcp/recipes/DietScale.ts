export class DietScale {
  private readonly order = ["vegan", "vegetarian", "pescetarian", "none"];

  Strictest(diets: string[]): string {
    return this.order[Math.max(0, ...diets.map((diet) => this.order.indexOf(diet)))];
  }
}
