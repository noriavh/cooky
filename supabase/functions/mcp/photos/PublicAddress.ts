export class PublicAddress {
  constructor(private readonly address: string) {}

  Url(): URL {
    const url = new URL(this.address);
    if (url.protocol !== "https:" || url.port !== "" || url.username !== "") {
      throw new Error("L'adresse de la photo doit être une adresse https:// publique, sans port ni identifiant");
    }
    if (!this.IsPublicHost(url.hostname)) {
      throw new Error(`L'adresse « ${url.hostname} » n'est pas un site public`);
    }
    return url;
  }

  private IsPublicHost(host: string): boolean {
    const name = host.replace(/\.$/, "");
    return name.includes(".") && !/^[\d.]+$/.test(name) && !name.startsWith("[") &&
      !/\.(local|localhost|internal|intranet|lan|home|arpa)$/.test(name);
  }
}
