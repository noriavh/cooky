import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { ICatalog } from "../catalog/ICatalog.ts";
import type { IProducts } from "../products/IProducts.ts";
import { ProductFields } from "../products/ProductFields.ts";
import type { ProductInput } from "../products/ProductInput.ts";
import type { IToolset } from "./IToolset.ts";
import { JsonAnswer } from "./JsonAnswer.ts";

export class ProductTools implements IToolset {
  constructor(
    private readonly products: IProducts,
    private readonly catalog: ICatalog,
  ) {}

  Register(server: McpServer): void {
    server.registerTool("search_products", {
      title: "Chercher des produits",
      description:
        "Cherche dans les produits du foyer. Le singulier et le pluriel sont équivalents.",
      inputSchema: z.object({
        query: z.string().default(""),
        limit: z.number().int().min(1).max(1000).default(50),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, async ({ query, limit }) => {
      const found = (await this.products.Shelf()).Matching(query);
      return new JsonAnswer({ total: found.length, products: found.slice(0, limit).map((product) => product.Serialize()) }).Result();
    });

    server.registerTool("create_product", {
      title: "Créer un produit",
      description: "Crée un produit, avec le rayon où il se trouve en magasin. Refusé si un produit du même nom existe déjà, au singulier ou au pluriel : chercher d'abord avec search_products.",
      inputSchema: z.object({ name: z.string().trim().min(1).max(200), aisle: this.Aisle(), default_unit: this.Unit(), always_at_home: this.AlwaysAtHome() }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    }, async (input) => {
      const existing = (await this.products.Shelf()).Named(input.name);
      if (existing) throw new Error(`Le produit « ${existing.Name()} » existe déjà (identifiant ${existing.Id()})`);
      return new JsonAnswer((await this.products.Created(await this.Fields(input))).Serialize()).Result();
    });

    server.registerTool("update_product", {
      title: "Modifier un produit",
      description:
        "Modifie le nom, le rayon ou l'unité par défaut d'un produit, ou dit s'il est toujours à la maison. Seuls les champs fournis changent.",
      inputSchema: z.object({ product_id: z.uuid(), name: z.string().trim().min(1).max(200).optional(), aisle: this.Aisle().optional(), default_unit: this.Unit(), always_at_home: this.AlwaysAtHome() })
        .refine(({ product_id: _, ...fields }) => Object.values(fields).some((value) => value !== undefined), "Aucun champ à modifier"),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    }, async ({ product_id, ...input }) =>
      new JsonAnswer((await this.products.Updated(product_id, await this.Fields(input))).Serialize()).Result());
  }

  private Fields(input: ProductInput): Promise<Record<string, unknown>> {
    return new ProductFields(input, this.catalog).Serialize();
  }

  private Aisle() {
    return z.string().min(1).describe("Rayon, tel que donné par list_reference_values");
  }

  private AlwaysAtHome() {
    return z.boolean().optional().describe("Toujours à la maison : laissé de côté quand la semaine s'ajoute aux courses");
  }

  private Unit() {
    return z.string().min(1).nullable().optional().describe("Unité par défaut, telle que donnée par list_reference_values");
  }
}
