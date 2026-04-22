import type { SupplierOffer } from "@wiremx/shared-types";

export interface ConnectorOfferPayload {
  supplier: string;
  mpn: string;
  supplierSku: string;
  offerUrl: string;
  currency: string;
  unitPrice: number;
  stockQuantity: number;
  rawPayload: Record<string, unknown>;
}

export interface SourceConnector {
  name: string;
  searchParts(query: string): Promise<ConnectorOfferPayload[]>;
  resolveMPN(mpn: string): Promise<ConnectorOfferPayload | null>;
  getOfferDetails(url: string): Promise<ConnectorOfferPayload | null>;
}

export type SupplierOfferInput = Omit<SupplierOffer, "id" | "createdAt" | "updatedAt">;
