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
        "Cherche dans les produits : « perso » (à l'utilisateur), « famille » (partagés avec sa famille) et « global » (communs à tous les utilisateurs de Cooky). Le singulier et le pluriel sont équivalents.",
      inputSchema: z.object({
        query: z.string().default(""),
        scope: z.enum(["tous", "perso", "famille", "global"]).default("tous"),
        limit: z.number().int().min(1).max(1000).default(50),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, async ({ query, scope, limit }) => {
      const found = (await this.products.Shelf()).Matching(query, scope);
      return new JsonAnswer({ total: found.length, products: found.slice(0, limit).map((product) => product.Serialize()) }).Result();
    });

    server.registerTool("create_product", {
      title: "Créer un produit personnel",
      description: "Crée un produit pour l'utilisateur ou sa famille. Refusé si un produit du même nom existe déjà, au singulier ou au pluriel. Ne crée jamais de produit global.",
      inputSchema: z.object({ name: z.string().trim().min(1).max(200), ...this.Placement() }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    }, async (input) => {
      const existing = (await this.products.Shelf()).Named(input.name);
      if (existing) throw new Error(`Le produit « ${existing.Name()} » existe déjà (identifiant ${existing.Id()})`);
      return new JsonAnswer((await this.products.Created(await this.Fields(input))).Serialize()).Result();
    });

    server.registerTool("update_product", {
      title: "Modifier un produit",
      description:
        "Modifie le nom, le rayon ou l'unité par défaut d'un produit. Seuls les champs fournis changent. Un produit global est commun à tous les utilisateurs de Cooky et réservé aux administrateurs : demander confirmation à l'utilisateur avant de le modifier.",
      inputSchema: z.object({ product_id: z.uuid(), name: z.string().trim().min(1).max(200).optional(), ...this.Placement() })
        .refine(({ product_id: _, ...fields }) => Object.values(fields).some((value) => value !== undefined), "Aucun champ à modifier"),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    }, async ({ product_id, ...input }) =>
      new JsonAnswer((await this.products.Updated(product_id, await this.Fields(input))).Serialize()).Result());
  }

  private Fields(input: ProductInput): Promise<Record<string, unknown>> {
    return new ProductFields(input, this.catalog).Serialize();
  }

  private Placement() {
    return {
      aisle: z.string().min(1).nullable().optional().describe("Rayon, tel que donné par list_reference_values"),
      default_unit: z.string().min(1).nullable().optional().describe("Unité par défaut, telle que donnée par list_reference_values"),
    };
  }
}
