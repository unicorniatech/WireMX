const ALLOWED_DOMAINS: Record<string, string[]> = {
  digikey: ["digikey.com", "www.digikey.com"],
  mouser: ["mouser.com", "mouser.mx", "www.mouser.com", "www.mouser.mx"],
  mercadolibre: ["mercadolibre.com.mx", "articulo.mercadolibre.com.mx"]
};

export function isAllowedUrl(url: string, connector: keyof typeof ALLOWED_DOMAINS): boolean {
  try {
    const { hostname } = new URL(url);
    return ALLOWED_DOMAINS[connector]?.includes(hostname) ?? false;
  } catch {
    return false;
  }
}
