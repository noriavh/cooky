import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { IPhotoAlbum } from "../photos/IPhotoAlbum.ts";
import type { IRemotePhotos } from "../photos/IRemotePhotos.ts";
import type { IRecipes } from "../recipes/IRecipes.ts";
import type { Recipe } from "../recipes/Recipe.ts";
import { RecipeAddress } from "../recipes/RecipeAddress.ts";
import type { IToolset } from "./IToolset.ts";
import { JsonAnswer } from "./JsonAnswer.ts";

export class RecipePhotoTools implements IToolset {
  constructor(
    private readonly recipes: IRecipes,
    private readonly remotePhotos: IRemotePhotos,
    private readonly album: IPhotoAlbum,
    private readonly origin: string,
  ) {}

  Register(server: McpServer): void {
    server.registerTool("set_recipe_photo_from_url", {
      title: "Mettre une photo depuis une adresse web",
      description:
        "Copie dans Cooky l'image se trouvant à une adresse https publique et en fait la photo de la recette, à la place de l'éventuelle photo actuelle. Il faut l'adresse directe du fichier image (5 Mo maximum).",
      inputSchema: z.object({ recipe_id: z.uuid(), image_url: z.url({ protocol: /^https$/ }) }),
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    }, async ({ recipe_id, image_url }) => {
      await this.EditableRecipe(recipe_id);
      const address = await this.album.AddressOf(await this.remotePhotos.At(image_url));
      return new JsonAnswer((await this.recipes.Illustrated(recipe_id, address)).Summary()).Result();
    });

    server.registerTool("get_recipe_photo_link", {
      title: "Obtenir le lien pour déposer une photo",
      description:
        "Donne le lien d'une page Cooky où l'utilisateur dépose lui-même la photo de la recette, depuis son téléphone ou son ordinateur. À utiliser quand la photo est jointe à la conversation ou se trouve sur son appareil : une pièce jointe ne peut pas être transmise par ce connecteur.",
      inputSchema: z.object({ recipe_id: z.uuid() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, async ({ recipe_id }) => {
      const recipe = await this.EditableRecipe(recipe_id);
      return new JsonAnswer({ upload_page: new RecipeAddress(this.origin, recipe.Id()).PhotoPage() }).Result();
    });
  }

  private async EditableRecipe(id: string): Promise<Recipe> {
    const recipe = await this.recipes.WithId(id);
    if (!recipe.IsEditable()) throw new Error("Cette recette appartient à un autre Cookier : sa photo ne peut pas être modifiée");
    return recipe;
  }
}
