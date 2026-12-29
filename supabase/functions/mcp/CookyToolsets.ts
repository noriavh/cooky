import type { SupabaseClient } from "@supabase/supabase-js";
import { Catalog } from "./catalog/Catalog.ts";
import { PhotoAlbum } from "./photos/PhotoAlbum.ts";
import { RemotePhotos } from "./photos/RemotePhotos.ts";
import { ProductMerges } from "./products/ProductMerges.ts";
import { Products } from "./products/Products.ts";
import { RecipeDrafts } from "./recipes/RecipeDrafts.ts";
import { Recipes } from "./recipes/Recipes.ts";
import { ShoppingEntries } from "./shopping/ShoppingEntries.ts";
import { ShoppingList } from "./shopping/ShoppingList.ts";
import { CatalogTools } from "./tools/CatalogTools.ts";
import type { IToolset } from "./tools/IToolset.ts";
import { ProductMergeTools } from "./tools/ProductMergeTools.ts";
import { ProductTools } from "./tools/ProductTools.ts";
import { RecipePhotoTools } from "./tools/RecipePhotoTools.ts";
import { RecipeReadingTools } from "./tools/RecipeReadingTools.ts";
import { RecipeWritingTools } from "./tools/RecipeWritingTools.ts";
import { ShoppingTools } from "./tools/ShoppingTools.ts";
import { WeekTools } from "./tools/WeekTools.ts";
import { WeekPlans } from "./week/WeekPlans.ts";

export class CookyToolsets {
  constructor(
    private readonly client: SupabaseClient,
    private readonly userId: string,
    private readonly projectUrl: string,
    private readonly appUrl: string,
  ) {}

  All(): IToolset[] {
    const catalog = new Catalog(this.client);
    const products = new Products(this.client);
    const recipes = new Recipes(this.client, this.appUrl);
    return [
      new CatalogTools(catalog),
      new RecipeReadingTools(recipes),
      new RecipeWritingTools(recipes, new RecipeDrafts(catalog, products)),
      new RecipePhotoTools(recipes, new RemotePhotos(fetch), new PhotoAlbum(this.client, this.userId, this.projectUrl), this.appUrl),
      new ProductTools(products, catalog),
      new ProductMergeTools(products, new ProductMerges(this.client)),
      new ShoppingTools(new ShoppingList(this.client), new ShoppingEntries(catalog, products)),
      new WeekTools(new WeekPlans(this.client)),
    ];
  }
}
