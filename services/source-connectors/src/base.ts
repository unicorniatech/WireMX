import type { SourceConnector } from "./types.js";

export abstract class BaseConnector implements SourceConnector {
  abstract name: string;
  abstract searchParts(query: string): Promise<Awaited<ReturnType<SourceConnector["searchParts"]>>>;
  abstract resolveMPN(mpn: string): Promise<Awaited<ReturnType<SourceConnector["resolveMPN"]>>>;
  abstract getOfferDetails(url: string): Promise<Awaited<ReturnType<SourceConnector["getOfferDetails"]>>>;
}
