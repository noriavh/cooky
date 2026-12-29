export class Photo {
  constructor(private readonly content: Uint8Array) {}

  Content(): Uint8Array {
    return this.content;
  }

  Extension(): string {
    const signature = String.fromCharCode(...this.content.slice(0, 12));
    if (signature.startsWith("\xff\xd8\xff")) return "jpg";
    if (signature.startsWith("\x89PNG\r\n\x1a\n")) return "png";
    if (signature.startsWith("GIF8")) return "gif";
    if (signature.startsWith("RIFF") && signature.endsWith("WEBP")) return "webp";
    if (signature.slice(4) === "ftypavif") return "avif";
    throw new Error("Le lien ne mène pas à une image JPEG, PNG, WebP, GIF ou AVIF. Il faut l'adresse directe du fichier image, pas celle de la page");
  }

  MimeType(): string {
    return `image/${this.Extension().replace("jpg", "jpeg")}`;
  }
}
