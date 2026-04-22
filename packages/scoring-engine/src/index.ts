import { VerificationState, type ConfidenceScore } from "@wiremx/shared-types";

export interface ScoreFactors {
  matchQuality: number;
  sourceReliability: number;
  freshness: number;
  mpnCertainty: number;
  metadataCompleteness: number;
  compatibilityConfidence: number;
  urlLiveness: number;
  stockAvailable: number;
  freshnessDecay: number;
}

const WEIGHTS: ScoreFactors = {
  matchQuality: 0.20,
  sourceReliability: 0.15,
  freshness: 0.10,
  mpnCertainty: 0.15,
  metadataCompleteness: 0.05,
  compatibilityConfidence: 0.10,
  urlLiveness: 0.15,
  stockAvailable: 0.05,
  freshnessDecay: 0.05
};

function clamp(input: number): number {
  return Math.max(0, Math.min(100, input));
}

export function computeFreshnessDecay(
  verifiedAt: Date | null,
  ttlHours: number = 72
): number {
  if (!verifiedAt) {
    return 0;
  }

  const ageMs = Date.now() - verifiedAt.getTime();
  const ttlMs = ttlHours * 60 * 60 * 1000;

  if (ageMs <= 0) {
    return 100;
  }

  if (ageMs >= ttlMs) {
    return 0;
  }

  return Math.round((1 - ageMs / ttlMs) * 100);
}

export function scoreToVerificationState(score: number, hasConflict: boolean): VerificationState {
  if (hasConflict) {
    return VerificationState.CONFLICT_DETECTED;
  }

  if (score >= 85) {
    return VerificationState.VERIFIED_RECENT;
  }

  if (score >= 60) {
    return VerificationState.VERIFIED_STALE;
  }

  if (score >= 40) {
    return VerificationState.MATCH_PROBABLE;
  }

  return VerificationState.UNVERIFIED_SUGGESTION;
}

export function computeConfidenceScore(factors: ScoreFactors): ConfidenceScore {
  const normalized = {
    matchQuality: clamp(factors.matchQuality),
    sourceReliability: clamp(factors.sourceReliability),
    freshness: clamp(factors.freshness),
    mpnCertainty: clamp(factors.mpnCertainty),
    metadataCompleteness: clamp(factors.metadataCompleteness),
    compatibilityConfidence: clamp(factors.compatibilityConfidence),
    urlLiveness: clamp(factors.urlLiveness),
    stockAvailable: clamp(factors.stockAvailable),
    freshnessDecay: clamp(factors.freshnessDecay)
  };

  const weightedTotal =
    normalized.matchQuality * WEIGHTS.matchQuality +
    normalized.sourceReliability * WEIGHTS.sourceReliability +
    normalized.freshness * WEIGHTS.freshness +
    normalized.mpnCertainty * WEIGHTS.mpnCertainty +
    normalized.metadataCompleteness * WEIGHTS.metadataCompleteness +
    normalized.compatibilityConfidence * WEIGHTS.compatibilityConfidence +
    normalized.urlLiveness * WEIGHTS.urlLiveness +
    normalized.stockAvailable * WEIGHTS.stockAvailable +
    normalized.freshnessDecay * WEIGHTS.freshnessDecay;

  return {
    confidenceScore: Math.round(weightedTotal),
    explanation: {
      ...normalized,
      weightedTotal: Number(weightedTotal.toFixed(2))
    }
  };
}
