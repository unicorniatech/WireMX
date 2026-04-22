import { BaseConnector } from "../base.js";
import type { ConnectorEnvConfig } from "../index.js";
import type { ConnectorOfferPayload } from "../types.js";
import { isAllowedUrl } from "../url-guard.js";

export class MercadolibreConnector extends BaseConnector {
  name = "mercadolibre";
  private readonly clientId?: string;
  private readonly clientSecret?: string;
  private readonly timeoutMs: number;
  private token: { value: string; expiresAtMs: number } | null = null;

  constructor(env: ConnectorEnvConfig = {}) {
    super();
    this.clientId = env.ML_CLIENT_ID;
    this.clientSecret = env.ML_CLIENT_SECRET;
    this.timeoutMs = env.URL_VERIFY_TIMEOUT_MS ?? 5000;
  }

  private isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  private buildStubOffer(input: { query?: string; mpn?: string; url?: string }): ConnectorOfferPayload {
    const mpn = input.mpn ?? "LM35DZ";
    return {
      supplier: "mercadolibre",
      mpn,
      supplierSku: `MLM-${mpn}`,
      offerUrl: input.url ?? `https://connector.stub/mercadolibre/offers/${mpn.toLowerCase()}`,
      currency: "MXN",
      unitPrice: 42,
      stockQuantity: 45,
      rawPayload: { query: input.query, mpn, url: input.url, source: "stub" }
    };
  }

  private parseNumber(value: unknown): number {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string") {
      const parsed = Number(value.replace(/[^\d.-]/g, ""));
      return Number.isFinite(parsed) ? parsed : 0;
    }

    return 0;
  }

  private async withRetry<T>(operation: () => Promise<T>): Promise<T> {
    let attempt = 0;
    let delayMs = 1000;
    let lastError: unknown;

    while (attempt < 3) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        attempt += 1;

        if (attempt >= 3) {
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, delayMs));
        delayMs *= 2;
      }
    }

    throw lastError;
  }

  private isRedirectStatus(statusCode: number): boolean {
    return [301, 302, 303, 307, 308].includes(statusCode);
  }

  private async headWithAllowlist(url: string): Promise<{ ok: boolean; statusCode: number; finalUrl: string }> {
    let currentUrl = url;
    const maxRedirects = 5;

    for (let hop = 0; hop <= maxRedirects; hop += 1) {
      if (!isAllowedUrl(currentUrl, "mercadolibre")) {
        console.warn(JSON.stringify({ event: "url_domain_rejected", connector: "mercadolibre", url: currentUrl }));
        return { ok: false, statusCode: 0, finalUrl: currentUrl };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const headResponse = await fetch(currentUrl, {
          method: "HEAD",
          signal: controller.signal,
          redirect: "manual"
        });

        if (this.isRedirectStatus(headResponse.status)) {
          const location = headResponse.headers.get("location");
          if (!location) {
            return { ok: false, statusCode: headResponse.status, finalUrl: currentUrl };
          }

          const nextUrl = new URL(location, currentUrl).toString();
          if (!isAllowedUrl(nextUrl, "mercadolibre")) {
            console.warn(JSON.stringify({ event: "url_domain_rejected", connector: "mercadolibre", url: nextUrl }));
            return { ok: false, statusCode: headResponse.status, finalUrl: nextUrl };
          }

          currentUrl = nextUrl;
          continue;
        }

        return { ok: headResponse.ok, statusCode: headResponse.status, finalUrl: currentUrl };
      } finally {
        clearTimeout(timer);
      }
    }

    return { ok: false, statusCode: 0, finalUrl: currentUrl };
  }

  private async fetchJson(url: string, init?: RequestInit): Promise<Record<string, unknown>> {
    const response = await this.withRetry(async () => {
      const res = await fetch(url, init);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res;
    });

    return (await response.json()) as Record<string, unknown>;
  }

  private async getToken(): Promise<string> {
    const now = Date.now();
    if (this.token && now < this.token.expiresAtMs - 30_000) {
      return this.token.value;
    }

    const body = {
      grant_type: "client_credentials",
      client_id: this.clientId,
      client_secret: this.clientSecret
    };

    const tokenPayload = await this.fetchJson("https://api.mercadolibre.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    const accessToken = String(tokenPayload.access_token ?? "");
    const expiresIn = this.parseNumber(tokenPayload.expires_in);
    if (!accessToken) {
      throw new Error("missing_access_token");
    }

    this.token = {
      value: accessToken,
      expiresAtMs: Date.now() + Math.max(expiresIn, 60) * 1000
    };

    return accessToken;
  }

  private mapItem(item: Record<string, unknown>, query: string): ConnectorOfferPayload {
    return {
      supplier: "mercadolibre",
      mpn: query,
      supplierSku: String(item.id ?? ""),
      offerUrl: String(item.permalink ?? ""),
      currency: String(item.currency_id ?? "MXN"),
      unitPrice: this.parseNumber(item.price),
      stockQuantity: Math.trunc(this.parseNumber(item.available_quantity)),
      rawPayload: item
    };
  }

  private deriveQueryFromUrl(url: string): string | null {
    try {
      const pathSegments = new URL(url).pathname
        .split("/")
        .filter(Boolean)
        .map((segment) => decodeURIComponent(segment));

      const slug = [...pathSegments].reverse().find((segment) => /[a-z]/i.test(segment));
      if (!slug) {
        return null;
      }

      const normalized = slug
        .replace(/^MLM-\d+-?/i, "")
        .replace(/[^a-z0-9-]/gi, " ")
        .replace(/-/g, " ")
        .trim();

      return normalized.length > 0 ? normalized : null;
    } catch {
      return null;
    }
  }

  async searchParts(query: string): Promise<ConnectorOfferPayload[]> {
    if (!this.isConfigured()) {
      console.warn(JSON.stringify({ event: "mercadolibre_connector_unconfigured" }));
      return [this.buildStubOffer({ query })];
    }

    try {
      const token = await this.getToken();
      const payload = await this.fetchJson(
        `https://api.mercadolibre.com/sites/MLM/search?q=${encodeURIComponent(query)}&limit=5`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const results = (payload.results as Array<Record<string, unknown>> | undefined) ?? [];
      const lowerQuery = query.toLowerCase();
      const filtered = results.filter((item) => String(item.title ?? "").toLowerCase().includes(lowerQuery));

      return filtered.map((item) => this.mapItem(item, query));
    } catch (error) {
      console.error(JSON.stringify({ event: "mercadolibre_fetch_failed", mpn: query, error: error instanceof Error ? error.message : String(error) }));
      return [];
    }
  }

  async resolveMPN(mpn: string): Promise<ConnectorOfferPayload | null> {
    if (!this.isConfigured()) {
      console.warn(JSON.stringify({ event: "mercadolibre_connector_unconfigured" }));
      return this.buildStubOffer({ mpn });
    }

    try {
      const results = await this.searchParts(mpn);
      return results[0] ?? null;
    } catch (error) {
      console.error(JSON.stringify({ event: "mercadolibre_fetch_failed", mpn, error: error instanceof Error ? error.message : String(error) }));
      return null;
    }
  }

  async getOfferDetails(url: string): Promise<ConnectorOfferPayload | null> {
    if (!isAllowedUrl(url, "mercadolibre")) {
      console.warn(JSON.stringify({ event: "url_domain_rejected", connector: "mercadolibre", url }));
      return null;
    }

    if (!this.isConfigured()) {
      console.warn(JSON.stringify({ event: "mercadolibre_connector_unconfigured" }));
      return null;
    }

    try {
      let validatedUrl = url;

      await this.withRetry(async () => {
        const liveness = await this.headWithAllowlist(url);
        if (!liveness.ok) {
          throw new Error(`HTTP ${liveness.statusCode}`);
        }

        validatedUrl = liveness.finalUrl;
      });

      const derivedQuery = this.deriveQueryFromUrl(validatedUrl);
      if (!derivedQuery) {
        return null;
      }

      const results = await this.searchParts(derivedQuery);
      const normalizedInputUrl = validatedUrl.replace(/\/+$/, "");
      const matched = results.find((offer) => offer.offerUrl.replace(/\/+$/, "") === normalizedInputUrl);

      return matched ?? null;
    } catch (error) {
      console.error(JSON.stringify({ event: "mercadolibre_fetch_failed", mpn: null, error: error instanceof Error ? error.message : String(error) }));
      return null;
    }
  }
}
