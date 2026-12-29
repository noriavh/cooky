import { supabase } from '@/integrations/supabase/client';

const BUCKET = 'recipe-images';

export class RecipePhotoFile {
  constructor(
    private readonly file: File,
    private readonly folder: string,
  ) {}

  async PublicUrl(): Promise<string> {
    const path: string = `${this.folder}/${Date.now()}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, await this.Reduced(), { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (error) throw error;
    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  private async Reduced(): Promise<Blob> {
    const picture: ImageBitmap = await this.Picture();
    const scale: number = Math.min(1, 1600 / Math.max(picture.width, picture.height));
    const canvas: HTMLCanvasElement = document.createElement('canvas');
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('La photo ne peut pas être convertie en JPEG'))), 'image/jpeg', 0.86),
    );
  }

  private async Picture(): Promise<ImageBitmap> {
    try {
      return await createImageBitmap(this.file);
    } catch {
      throw Object.assign(new Error('Ce fichier n’est pas une image lisible. Essaie avec un JPEG ou un PNG.'), { code: 'P0001' });
    }
  }
}

export class StoredPhoto {
  constructor(private readonly url: string) {}

  async Discard(): Promise<void> {
    const path: string | undefined = this.url.split(`/${BUCKET}/`)[1];
    if (path) await supabase.storage.from(BUCKET).remove([decodeURIComponent(path)]);
  }
}
