import { BaseConnector } from "../base.js";
import type { ConnectorEnvConfig } from "../index.js";
import type { ConnectorOfferPayload } from "../types.js";
import { isAllowedUrl } from "../url-guard.js";

export class DigikeyConnector extends BaseConnector {
  name = "digikey";
  private readonly clientId?: string;
  private readonly clientSecret?: string;
  private readonly timeoutMs: number;
  private token: { value: string; expiresAtMs: number } | null = null;

  constructor(env: ConnectorEnvConfig = {}) {
    super();
    this.clientId = env.DIGIKEY_CLIENT_ID;
    this.clientSecret = env.DIGIKEY_CLIENT_SECRET;
    this.timeoutMs = env.URL_VERIFY_TIMEOUT_MS ?? 5000;
  }

  private isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  private buildStubOffer(input: { query?: string; mpn?: string; url?: string }): ConnectorOfferPayload {
    const mpn = input.mpn ?? "TMP36GT9Z";
    return {
      supplier: "digikey",
      mpn,
      supplierSku: `${mpn}-ND`,
      offerUrl: input.url ?? `https://connector.stub/digikey/offers/${mpn.toLowerCase()}`,
      currency: "USD",
      unitPrice: 1.95,
      stockQuantity: 120,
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

  private mapProduct(result: Record<string, unknown>): ConnectorOfferPayload {
    const priceBreaks = (result.StandardPricing as Array<Record<string, unknown>> | undefined) ?? [];
    const firstPriceBreak = priceBreaks[0] ?? {};

    return {
      supplier: "digikey",
      mpn: String(result.ManufacturerProductNumber ?? ""),
      supplierSku: String(result.DigiKeyPartNumber ?? ""),
      offerUrl: String(result.ProductUrl ?? ""),
      currency: "USD",
      unitPrice: this.parseNumber(firstPriceBreak.UnitPrice ?? result.UnitPrice),
      stockQuantity: Math.trunc(this.parseNumber(result.QuantityAvailable)),
      rawPayload: result
    };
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
      if (!isAllowedUrl(currentUrl, "digikey")) {
        console.warn(JSON.stringify({ event: "url_domain_rejected", connector: "digikey", url: currentUrl }));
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
          if (!isAllowedUrl(nextUrl, "digikey")) {
            console.warn(JSON.stringify({ event: "url_domain_rejected", connector: "digikey", url: nextUrl }));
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

  private async fetchJson(url: string, init: RequestInit): Promise<Record<string, unknown>> {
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

    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: this.clientId ?? "",
      client_secret: this.clientSecret ?? ""
    });

    const tokenResponse = await this.fetchJson("https://api.digikey.com/v1/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: body.toString()
    });

    const accessToken = String(tokenResponse.access_token ?? "");
    const expiresInSeconds = this.parseNumber(tokenResponse.expires_in);
    if (!accessToken) {
      throw new Error("missing_access_token");
    }

    this.token = {
      value: accessToken,
      expiresAtMs: Date.now() + Math.max(expiresInSeconds, 60) * 1000
    };

    return accessToken;
  }

  private async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await this.getToken();
    return {
      Authorization: `Bearer ${token}`,
      "X-DIGIKEY-Client-Id": this.clientId ?? "",
      "X-DIGIKEY-Locale-Site": "US",
      "X-DIGIKEY-Locale-Language": "en",
      "X-DIGIKEY-Locale-Currency": "USD",
      "Content-Type": "application/json"
    };
  }

  async searchParts(query: string): Promise<ConnectorOfferPayload[]> {
    if (!this.isConfigured()) {
      console.warn(JSON.stringify({ event: "digikey_connector_unconfigured" }));
      return [this.buildStubOffer({ query })];
    }

    try {
      const headers = await this.getAuthHeaders();
      const payload = await this.fetchJson("https://api.digikey.com/products/v4/search/keyword", {
        method: "POST",
        headers,
        body: JSON.stringify({ keywords: query, limit: 5 })
      });

      const products = (payload.Products as Array<Record<string, unknown>> | undefined) ?? [];
      return products.map((result) => this.mapProduct(result));
    } catch (error) {
      console.error(JSON.stringify({ event: "digikey_fetch_failed", mpn: query, error: error instanceof Error ? error.message : String(error) }));
      return [];
    }
  }

  async resolveMPN(mpn: string): Promise<ConnectorOfferPayload | null> {
    if (!this.isConfigured()) {
      console.warn(JSON.stringify({ event: "digikey_connector_unconfigured" }));
      return this.buildStubOffer({ mpn });
    }

    try {
      const headers = await this.getAuthHeaders();
      const response = await this.withRetry(async () => {
        const res = await fetch(`https://api.digikey.com/products/v4/search/${encodeURIComponent(mpn)}/productdetails`, {
          method: "GET",
          headers
        });

        if (res.status === 404) {
          return res;
        }

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        return res;
      });

      if (response.status === 404) {
        return null;
      }

      const payload = (await response.json()) as Record<string, unknown>;
      const product = (payload.Product as Record<string, unknown> | undefined) ?? payload;
      return this.mapProduct(product);
    } catch (error) {
      console.error(JSON.stringify({ event: "digikey_fetch_failed", mpn, error: error instanceof Error ? error.message : String(error) }));
      return null;
    }
  }

  async getOfferDetails(url: string): Promise<ConnectorOfferPayload | null> {
    if (!isAllowedUrl(url, "digikey")) {
      console.warn(JSON.stringify({ event: "url_domain_rejected", connector: "digikey", url }));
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

      const pathSegments = new URL(validatedUrl).pathname.split("/").filter(Boolean);
      const partLike = pathSegments.find((segment) => /[a-z0-9].*[-_].*[a-z0-9]/i.test(segment));
      if (!partLike) {
        return null;
      }

      const resolved = await this.resolveMPN(partLike.replace(/_/g, "-"));
      if (!resolved) {
        return null;
      }

      return {
        ...resolved,
        offerUrl: validatedUrl
      };
    } catch (error) {
      console.error(JSON.stringify({ event: "digikey_fetch_failed", mpn: null, error: error instanceof Error ? error.message : String(error) }));
      return null;
    }
  }
}
