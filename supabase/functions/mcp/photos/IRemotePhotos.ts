import type { Photo } from "./Photo.ts";

export interface IRemotePhotos {
  At(address: string): Promise<Photo>;
}
