export enum VerificationState {
  VERIFIED_RECENT = "VERIFIED_RECENT",
  VERIFIED_STALE = "VERIFIED_STALE",
  MATCH_PROBABLE = "MATCH_PROBABLE",
  UNVERIFIED_SUGGESTION = "UNVERIFIED_SUGGESTION",
  CONFLICT_DETECTED = "CONFLICT_DETECTED",
  DEPRECATED = "DEPRECATED"
}

export enum CompatibilityStatus {
  Compatible = "Compatible",
  Warning = "Warning",
  Conflict = "Conflict"
}

export interface ConfidenceScore {
  confidenceScore: number;
  explanation: {
    matchQuality: number;
    sourceReliability: number;
    freshness: number;
    mpnCertainty: number;
    metadataCompleteness: number;
    compatibilityConfidence: number;
    urlLiveness: number;
    stockAvailable: number;
    freshnessDecay: number;
    weightedTotal: number;
  };
}

export interface Component {
  id: string;
  name: string;
  description?: string | null;
  mpn?: string | null;
  aliases: string[];
  family?: string | null;
  manufacturerId?: string | null;
  verificationStatus: VerificationState;
  confidenceScore: number;
  rawPayload?: unknown | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SupplierOffer {
  id: string;
  componentId: string;
  supplier: string;
  supplierSku?: string | null;
  mpn?: string | null;
  offerUrl?: string | null;
  currency?: string | null;
  unitPrice?: number | null;
  stockQuantity?: number | null;
  leadTimeDays?: number | null;
  verificationStatus: VerificationState;
  confidenceScore: number;
  verifiedAt?: Date | null;
  rawPayload?: unknown | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CadAsset {
  id: string;
  componentId: string;
  source: string;
  symbolUrl?: string | null;
  footprintUrl?: string | null;
  model3dUrl?: string | null;
  packageName?: string | null;
  verificationStatus: VerificationState;
  confidenceScore: number;
  rawPayload?: unknown | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MechanicalAsset {
  id: string;
  componentId: string;
  source: string;
  assetType: string;
  assetUrl?: string | null;
  format?: string | null;
  verificationStatus: VerificationState;
  confidenceScore: number;
  rawPayload?: unknown | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface VerificationEvent {
  id: string;
  componentId?: string | null;
  supplierOfferId?: string | null;
  eventType: string;
  source: string;
  success: boolean;
  verificationState: VerificationState;
  message?: string | null;
  verifiedAt: Date;
  rawPayload?: unknown | null;
  createdAt: Date;
}

export interface CompatibilityRule {
  id: string;
  name: string;
  ruleType: string;
  statusOnFail: CompatibilityStatus;
  expression: string;
  version: string;
  active: boolean;
  rawPayload?: unknown | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ComponentCandidate {
  component: Pick<Component, "id" | "name" | "description" | "family" | "mpn" | "verificationStatus">;
  confidence: ConfidenceScore;
  reason: string;
}
