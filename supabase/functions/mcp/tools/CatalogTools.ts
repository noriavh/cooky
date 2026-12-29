import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { ICatalog } from "../catalog/ICatalog.ts";
import type { IToolset } from "./IToolset.ts";
import { JsonAnswer } from "./JsonAnswer.ts";

export class CatalogTools implements IToolset {
  constructor(private readonly catalog: ICatalog) {}

  Register(server: McpServer): void {
    server.registerTool("list_reference_values", {
      title: "Lister les unités, rayons, origines et tags",
      description:
        "Liste les valeurs acceptées par Cooky pour les unités, rayons, origines et tags. Les produits des rayons de non_food_aisles ne peuvent pas entrer dans une recette. À consulter avant de créer ou modifier une recette, un produit ou un article.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, () => this.Values());
  }

  private async Values() {
    const [units, aisles, nonFoodAisles, origins, tags] = await Promise.all([
      this.catalog.Units(),
      this.catalog.Aisles(),
      this.catalog.NonFoodAisles(),
      this.catalog.Origins(),
      this.catalog.Tags(),
    ]);
    return new JsonAnswer({
      units: units.Labels(),
      aisles: aisles.Labels(),
      non_food_aisles: nonFoodAisles.Labels(),
      origins: origins.Labels(),
      tags: tags.Labels(),
    }).Result();
  }
}
