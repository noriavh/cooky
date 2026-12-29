import type { IRemotePhotos } from "./IRemotePhotos.ts";
import { Photo } from "./Photo.ts";
import { PublicAddress } from "./PublicAddress.ts";

export class RemotePhotos implements IRemotePhotos {
  constructor(
    private readonly request: typeof fetch,
    private readonly maximumBytes: number = 5 * 1024 * 1024,
    private readonly maximumRedirects: number = 3,
  ) {}

  async At(address: string): Promise<Photo> {
    const signal = AbortSignal.timeout(15000);
    const response = await this.Response(new PublicAddress(address).Url(), this.maximumRedirects, signal);
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Le site a refusé de fournir la photo (code ${response.status})`);
    }
    return new Photo(await this.Content(response));
  }

  private async Response(url: URL, redirects: number, signal: AbortSignal): Promise<Response> {
    const response = await this.request(url, { redirect: "manual", signal, headers: { accept: "image/*" } })
      .catch(() => {
        throw new Error(`Le site « ${url.hostname} » n'a pas répondu`);
      });
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) return response;
    await response.body?.cancel();
    if (redirects === 0) throw new Error("L'adresse de la photo redirige trop de fois");
    return this.Response(new PublicAddress(new URL(location, url).href).Url(), redirects - 1, signal);
  }

  private async Content(response: Response): Promise<Uint8Array> {
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of response.body ?? []) {
      size += chunk.length;
      if (size > this.maximumBytes) throw new Error("La photo dépasse 5 Mo");
      chunks.push(chunk);
    }
    return new Uint8Array(await new Blob(chunks as BlobPart[]).arrayBuffer());
  }
}
