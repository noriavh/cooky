import type { ProductMergeRow } from "./ProductMergeRow.ts";

export class ProductMerge {
  constructor(private readonly row: ProductMergeRow) {}

  Preview(): Record<string, unknown> {
    return {
      merge_id: this.row.merge_id,
      deleted_product: this.row.source,
      kept_product: this.row.target,
      moved_to_kept_product: this.Moved(),
      warnings: this.Warnings(),
    };
  }

  Result(): Record<string, unknown> {
    return { deleted_product: this.row.source, kept_product: this.row.target, moved_to_kept_product: this.Moved() };
  }

  private Moved(): Record<string, unknown> {
    return {
      recipes: this.row.recipes,
      shopping_items: this.row.shopping_items,
      essential_products: this.row.essentials,
    };
  }

  private Warnings(): string[] {
    const { source, target } = this.row;
    return [
      `« ${source.name} » sera supprimé définitivement, et remplacé partout par « ${target.name} ».`,
      ...this.When(
        source.aisle !== target.aisle,
        `Les rayons diffèrent : ${source.aisle ?? "aucun"} pour le supprimé, ${target.aisle ?? "aucun"} pour le conservé. Le régime des recettes n'est pas recalculé.`,
      ),
      ...this.When(
        source.default_unit !== target.default_unit,
        `Les unités par défaut diffèrent : ${source.default_unit ?? "aucune"} pour le supprimé, ${target.default_unit ?? "aucune"} pour le conservé. Les quantités existantes gardent leur unité.`,
      ),
      ...this.When(this.LosesMonths(), "Les mois de saison du produit supprimé seront perdus."),
    ];
  }

  private LosesMonths(): boolean {
    return !this.row.months_copied && this.row.source_months.some((month) => !this.row.target_months.includes(month));
  }

  private When(condition: boolean, warning: string): string[] {
    return condition ? [warning] : [];
  }
}
