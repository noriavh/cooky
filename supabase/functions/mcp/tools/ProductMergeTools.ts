import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { IProductMerges } from "../products/IProductMerges.ts";
import type { IProducts } from "../products/IProducts.ts";
import { ProductDuplicates } from "../products/ProductDuplicates.ts";
import type { IToolset } from "./IToolset.ts";
import { JsonAnswer } from "./JsonAnswer.ts";

export class ProductMergeTools implements IToolset {
  constructor(
    private readonly products: IProducts,
    private readonly merges: IProductMerges,
  ) {}

  Register(server: McpServer): void {
    server.registerTool("find_duplicate_products", {
      title: "Repérer les produits en double",
      description:
        "Liste les groupes de produits dont le nom ne diffère que par les accents, les majuscules ou le pluriel. Ce sont des doublons possibles, pas certains : « Pâté » et « Pâtes » sont deux produits différents.",
      inputSchema: z.object({ scope: z.enum(["tous", "perso", "famille", "global"]).default("tous") }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, async ({ scope }) => {
      const groups = new ProductDuplicates((await this.products.Shelf()).Matching("", scope)).Groups();
      return new JsonAnswer({ total: groups.length, groups: groups.map((group) => group.map((product) => product.Serialize())) }).Result();
    });

    server.registerTool("preview_product_merge", {
      title: "Préparer la fusion de deux produits",
      description:
        "Étape 1 sur 2 : décrit la fusion de deux produits sans rien changer aux produits. Montrer à l'utilisateur le produit supprimé, le produit conservé, ce qui sera déplacé et tous les warnings, puis lui demander s'il est d'accord. L'aperçu est valable 15 minutes.",
      inputSchema: z.object({
        deleted_product_id: z.uuid().describe("Le doublon, qui sera supprimé"),
        kept_product_id: z.uuid().describe("Le produit conservé, qui remplace le doublon partout"),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    }, async ({ deleted_product_id, kept_product_id }) =>
      new JsonAnswer({
        ...(await this.merges.Prepared(deleted_product_id, kept_product_id)).Preview(),
        next_step:
          "Rien n'a été supprimé. Demander une première confirmation avec ces informations, puis une seconde qui nomme le produit supprimé, dans deux messages séparés. N'appeler merge_products qu'après deux réponses claires de l'utilisateur.",
      }).Result());

    server.registerTool("merge_products", {
      title: "Fusionner deux produits (suppression définitive)",
      description:
        "Étape 2 sur 2 : SUPPRIME DÉFINITIVEMENT le doublon et le remplace partout par le produit conservé. Interdit sans double confirmation : l'utilisateur doit avoir accepté l'aperçu, puis confirmé une seconde fois, dans un autre message, la suppression du produit nommé. Une demande générale comme « fusionne tous les doublons » ne vaut pas confirmation : chaque fusion a son aperçu et ses deux confirmations. En cas de doute, ne pas appeler cet outil.",
      inputSchema: z.object({
        merge_id: z.uuid().describe("Donné par preview_product_merge"),
        deleted_product_name: z.string().min(1).describe("Nom exact du produit supprimé, tel que confirmé par l'utilisateur"),
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    }, async ({ merge_id, deleted_product_name }) =>
      new JsonAnswer((await this.merges.Completed(merge_id, deleted_product_name)).Result()).Result());
  }
}
