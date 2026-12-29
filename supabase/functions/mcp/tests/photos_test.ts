import { assertEquals, assertRejects, assertThrows } from "@std/assert";
import { PublicAddress } from "../photos/PublicAddress.ts";
import { RemotePhotos } from "../photos/RemotePhotos.ts";

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const answering = (...responses: Response[]) => new RemotePhotos((() => Promise.resolve(responses.shift()!)) as typeof fetch, 1000, 2);
const redirection = (location: string) => new Response(null, { status: 302, headers: { location } });

Deno.test("seules les adresses https publiques sont acceptées", () => {
  for (
    const address of [
      "http://site.be/a.png", "https://localhost/a.png", "https://127.0.0.1/a.png", "https://0x7f.1/a.png", "https://2130706433/a.png",
      "https://[::1]/a.png", "https://10.0.0.1./a.png", "https://kong/a.png", "https://site.be:8443/a.png", "https://x@site.be/a.png",
      "https://metadata.google.internal/a.png", "file:///etc/passwd",
    ]
  ) assertThrows(() => new PublicAddress(address).Url(), Error, undefined, address);
  assertEquals(new PublicAddress("https://images.site.be/a.png").Url().hostname, "images.site.be");
});

Deno.test("une image est reconnue à son contenu", async () => {
  const photo = await answering(redirection("/b.png"), new Response(png)).At("https://site.be/a.png");
  assertEquals([photo.Extension(), photo.MimeType()], ["png", "image/png"]);
  const page = await answering(new Response("<html><script>", { headers: { "content-type": "image/png" } })).At("https://site.be/a.png");
  assertThrows(() => page.Extension(), Error, "ne mène pas à une image");
});

Deno.test("les redirections privées, trop longues et les photos trop lourdes sont refusées", async () => {
  await assertRejects(() => answering(redirection("https://127.0.0.1/a")).At("https://site.be/a"), Error, "pas un site public");
  await assertRejects(() => answering(redirection("/b"), redirection("/c"), redirection("/d")).At("https://site.be/a"), Error, "redirige trop");
  await assertRejects(() => answering(new Response(new Uint8Array(1001))).At("https://site.be/a"), Error, "dépasse 5 Mo");
  await assertRejects(() => answering(new Response("", { status: 403 })).At("https://site.be/a"), Error, "code 403");
  const unreachable = new RemotePhotos((() => Promise.reject(new TypeError("dns"))) as typeof fetch);
  await assertRejects(() => unreachable.At("https://site.be/a"), Error, "« site.be » n'a pas répondu");
});
