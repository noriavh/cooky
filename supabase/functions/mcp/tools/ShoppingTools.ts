import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { IShoppingEntries } from "../shopping/IShoppingEntries.ts";
import type { IShoppingList } from "../shopping/IShoppingList.ts";
import type { ShoppingItem } from "../shopping/ShoppingItem.ts";
import type { IToolset } from "./IToolset.ts";
import { JsonAnswer } from "./JsonAnswer.ts";

export class ShoppingTools implements IToolset {
  constructor(
    private readonly list: IShoppingList,
    private readonly entries: IShoppingEntries,
  ) {}

  Register(server: McpServer): void {
    server.registerTool("get_shopping_list", {
      title: "Lire la liste de courses",
      description: "Donne la liste de courses de l'utilisateur, ou celle de sa famille s'il en a une.",
      inputSchema: z.object({ include_checked: z.boolean().default(true).describe("Inclure les articles déjà cochés") }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, async ({ include_checked }) => {
      const items = await this.list.Items();
      return this.Answer(items.filter((item) => include_checked || item.IsPending()));
    });

    server.registerTool("add_shopping_items", {
      title: "Ajouter à la liste de courses",
      description:
        "Ajoute des articles à la liste de courses. Lire d'abord la liste : si un article non coché y est déjà, modifier plutôt sa quantité avec update_shopping_item. Sans précision, l'unité et le rayon viennent du produit Cooky du même nom.",
      inputSchema: z.object({
        items: z.array(z.object({
          name: z.string().trim().min(1).max(200),
          quantity: this.Quantity(),
          unit: z.string().min(1).nullable().optional(),
          aisle: z.string().min(1).nullable().optional(),
          product_id: z.uuid().nullable().optional(),
        })).min(1).max(100),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    }, async ({ items }) => this.Answer(await this.list.Added(await this.entries.Entries(items))));

    server.registerTool("update_shopping_item", {
      title: "Modifier un article de la liste de courses",
      description: "Change la quantité, l'unité ou le rayon d'un article, ou le coche et le décoche. Seuls les champs fournis changent.",
      inputSchema: z.object({
        item_id: z.uuid(),
        quantity: this.Quantity(),
        unit: z.string().min(1).nullable().optional(),
        aisle: z.string().min(1).optional(),
        checked: z.boolean().optional(),
      }).refine(({ item_id: _, ...fields }) => Object.values(fields).some((value) => value !== undefined), "Aucun champ à modifier"),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    }, async ({ item_id, ...change }) =>
      this.Answer([await this.list.Updated(item_id, await this.entries.Changes(change))]));

    server.registerTool("remove_shopping_items", {
      title: "Retirer de la liste de courses",
      description: "Retire définitivement des articles de la liste de courses. La réponse donne les articles réellement retirés.",
      inputSchema: z.object({ item_ids: z.array(z.uuid()).min(1).max(100) }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    }, async ({ item_ids }) => this.Answer(await this.list.Removed(item_ids)));
  }

  private Quantity() {
    return z.number().positive().nullable().optional();
  }

  private Answer(items: ShoppingItem[]) {
    return new JsonAnswer({ total: items.length, items: items.map((item) => item.Serialize()) }).Result();
  }
}
