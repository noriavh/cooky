import type { Photo } from "./Photo.ts";

export interface IPhotoAlbum {
  AddressOf(photo: Photo): Promise<string>;
}
