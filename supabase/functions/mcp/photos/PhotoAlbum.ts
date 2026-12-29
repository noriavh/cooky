import type { SupabaseClient } from "@supabase/supabase-js";
import type { IPhotoAlbum } from "./IPhotoAlbum.ts";
import type { Photo } from "./Photo.ts";

export class PhotoAlbum implements IPhotoAlbum {
  constructor(
    private readonly client: SupabaseClient,
    private readonly folder: string,
    private readonly projectUrl: string,
  ) {}

  async AddressOf(photo: Photo): Promise<string> {
    const path = `${this.folder}/${crypto.randomUUID()}.${photo.Extension()}`;
    const { error } = await this.client.storage.from("recipe-images").upload(path, photo.Content(), {
      cacheControl: "3600",
      contentType: photo.MimeType(),
      upsert: false,
    });
    if (error) throw new Error(`La photo n'a pas pu être enregistrée dans Cooky : ${error.message}`);
    return `${this.projectUrl}/storage/v1/object/public/recipe-images/${path}`;
  }
}
