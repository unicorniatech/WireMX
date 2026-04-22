import { BaseConnector } from "../base.js";
import type { ConnectorEnvConfig } from "../index.js";
import type { ConnectorOfferPayload } from "../types.js";
import { isAllowedUrl } from "../url-guard.js";

export class MouserConnector extends BaseConnector {
  name = "mouser";
  private readonly apiKey?: string;
  private readonly timeoutMs: number;

  constructor(env: ConnectorEnvConfig = {}) {
    super();
    this.apiKey = env.MOUSER_API_KEY;
    this.timeoutMs = env.URL_VERIFY_TIMEOUT_MS ?? 5000;
  }

  private isConfigured(): boolean {
    return Boolean(this.apiKey);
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

  private parseAvailability(value: unknown): number {
    if (typeof value === "number" && Number.isFinite(value)) {
      return Math.trunc(value);
    }

    if (typeof value === "string") {
      const parsed = Number(value.replace(/[^\d]/g, ""));
      return Number.isFinite(parsed) ? Math.trunc(parsed) : 0;
    }

    return 0;
  }

  private buildStubOffer(input: { query?: string; mpn?: string; url?: string }): ConnectorOfferPayload {
    const mpn = input.mpn ?? "DHT22";
    return {
      supplier: "mouser",
      mpn,
      supplierSku: `579-${mpn}`,
      offerUrl: input.url ?? `https://connector.stub/mouser/offers/${mpn.toLowerCase()}`,
      currency: "USD",
      unitPrice: 5.9,
      stockQuantity: 200,
      rawPayload: { query: input.query, mpn, url: input.url, source: "stub" }
    };
  }

  private mapResult(result: Record<string, unknown>, fallbackMpn: string): ConnectorOfferPayload {
    const priceBreaks = (result.PriceBreaks as Array<Record<string, unknown>> | undefined) ?? [];
    const firstPriceBreak = priceBreaks[0] ?? {};

    return {
      supplier: "mouser",
      mpn: String(result.ManufacturerPartNumber ?? fallbackMpn),
      supplierSku: String(result.MouserPartNumber ?? ""),
      offerUrl: String(result.ProductDetailUrl ?? ""),
      currency: "USD",
      unitPrice: this.parseNumber(firstPriceBreak.Price),
      stockQuantity: this.parseAvailability(result.Availability),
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
      if (!isAllowedUrl(currentUrl, "mouser")) {
        console.warn(JSON.stringify({ event: "url_domain_rejected", connector: "mouser", url: currentUrl }));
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
          if (!isAllowedUrl(nextUrl, "mouser")) {
            console.warn(JSON.stringify({ event: "url_domain_rejected", connector: "mouser", url: nextUrl }));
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

  private async postSearch(url: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
    const response = await this.withRetry(async () => {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      return res;
    });

    return (await response.json()) as Record<string, unknown>;
  }

  private deriveMpnFromUrl(url: string): string | null {
    try {
      const pathSegments = new URL(url).pathname.split("/").filter(Boolean).map((segment) => decodeURIComponent(segment));
      const productDetailIndex = pathSegments.findIndex((segment) => segment.toLowerCase() === "productdetail");

      const candidates = productDetailIndex >= 0
        ? pathSegments.slice(productDetailIndex + 1)
        : pathSegments;

      const normalized = candidates
        .map((segment) => segment.replace(/[^a-z0-9-]/gi, ""))
        .find((segment) => /[a-z]/i.test(segment) && /\d/.test(segment));

      return normalized || null;
    } catch {
      return null;
    }
  }

  async searchParts(query: string): Promise<ConnectorOfferPayload[]> {
    if (!this.isConfigured()) {
      console.warn(JSON.stringify({ event: "mouser_connector_unconfigured" }));
      return [this.buildStubOffer({ query })];
    }

    try {
      const payload = await this.postSearch(
        `https://api.mouser.com/api/v1/search/keyword?apiKey=${encodeURIComponent(this.apiKey ?? "")}`,
        {
          SearchByKeywordRequest: {
            keyword: query,
            records: 5,
            startingRecord: 0,
            searchOptions: "None",
            searchWithSYMlink: "False"
          }
        }
      );

      const searchResults = (payload.SearchResults as Record<string, unknown> | undefined) ?? {};
      const parts = (searchResults.Parts as Array<Record<string, unknown>> | undefined) ?? [];
      return parts.map((result) => this.mapResult(result, query));
    } catch (error) {
      console.error(JSON.stringify({ event: "mouser_fetch_failed", mpn: query, error: error instanceof Error ? error.message : String(error) }));
      return [];
    }
  }

  async resolveMPN(mpn: string): Promise<ConnectorOfferPayload | null> {
    if (!this.isConfigured()) {
      console.warn(JSON.stringify({ event: "mouser_connector_unconfigured" }));
      return this.buildStubOffer({ mpn });
    }

    try {
      const payload = await this.postSearch(
        `https://api.mouser.com/api/v1/search/partnumber?apiKey=${encodeURIComponent(this.apiKey ?? "")}`,
        {
          SearchByPartRequest: {
            mouserPartNumber: mpn,
            partSearchOptions: "None"
          }
        }
      );

      const searchResults = (payload.SearchResults as Record<string, unknown> | undefined) ?? {};
      const parts = (searchResults.Parts as Array<Record<string, unknown>> | undefined) ?? [];
      const first = parts[0];
      return first ? this.mapResult(first, mpn) : null;
    } catch (error) {
      console.error(JSON.stringify({ event: "mouser_fetch_failed", mpn, error: error instanceof Error ? error.message : String(error) }));
      return null;
    }
  }

  async getOfferDetails(url: string): Promise<ConnectorOfferPayload | null> {
    if (!isAllowedUrl(url, "mouser")) {
      console.warn(JSON.stringify({ event: "url_domain_rejected", connector: "mouser", url }));
      return null;
    }

    if (!this.isConfigured()) {
      console.warn(JSON.stringify({ event: "mouser_connector_unconfigured" }));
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

      const derivedMpn = this.deriveMpnFromUrl(validatedUrl);
      if (!derivedMpn) {
        return null;
      }

      const resolved = await this.resolveMPN(derivedMpn);
      if (!resolved || (resolved.rawPayload as { source?: unknown }).source === "stub") {
        return null;
      }

      return {
        ...resolved,
        offerUrl: validatedUrl
      };
    } catch (error) {
      console.error(JSON.stringify({ event: "mouser_fetch_failed", mpn: null, error: error instanceof Error ? error.message : String(error) }));
      return null;
    }
  }
}
