import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { IProducts } from "../products/IProducts.ts";
import type { IShoppingEntries } from "../shopping/IShoppingEntries.ts";
import type { IShoppingList } from "../shopping/IShoppingList.ts";
import type { ShoppingItem } from "../shopping/ShoppingItem.ts";
import type { IToolset } from "./IToolset.ts";
import { JsonAnswer } from "./JsonAnswer.ts";

export class ShoppingTools implements IToolset {
  constructor(
    private readonly list: IShoppingList,
    private readonly entries: IShoppingEntries,
    private readonly products: IProducts,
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
        "Ajoute des articles à la liste de courses. Lire d'abord la liste : si un article non coché y est déjà, modifier plutôt sa quantité avec update_shopping_item. Chaque article est relié au produit Cooky du même nom, au singulier ou au pluriel, qui donne l'unité et le rayon par défaut. Les articles de unlinked_items n'ont pas trouvé leur produit : si l'un des similar_products convient, retirer l'article et l'ajouter à nouveau avec son product_id ; sinon, le signaler à l'utilisateur.",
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
    }, async ({ items }) => {
      const added = await this.list.Added(await this.entries.Entries(items));
      return this.Answer(added, { unlinked_items: await this.Unlinked(added) });
    });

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

  private async Unlinked(items: ShoppingItem[]): Promise<Record<string, unknown>[]> {
    const unlinked = items.filter((item) => !item.IsLinked());
    if (unlinked.length === 0) return [];
    const shelf = await this.products.Shelf();
    return unlinked.map((item) => ({
      name: item.Name(),
      similar_products: shelf.Similar(item.Name()).map((product) => product.Serialize()),
    }));
  }

  private Answer(items: ShoppingItem[], details: Record<string, unknown> = {}) {
    return new JsonAnswer({ total: items.length, items: items.map((item) => item.Serialize()), ...details }).Result();
  }
}
