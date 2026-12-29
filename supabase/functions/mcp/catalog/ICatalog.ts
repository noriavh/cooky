import type { CatalogList } from "./CatalogList.ts";

export interface ICatalog {
  Units(): Promise<CatalogList>;
  Aisles(): Promise<CatalogList>;
  NonFoodAisles(): Promise<CatalogList>;
  Origins(): Promise<CatalogList>;
  Tags(): Promise<CatalogList>;
}
