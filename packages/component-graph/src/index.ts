import { computeConfidenceScore } from "@wiremx/scoring-engine";
import {
  VerificationState,
  type Component,
  type ComponentCandidate
} from "@wiremx/shared-types";

export interface ResolveContext {
  components: Component[];
}

function normalize(input: string): string {
  return input.trim().toLowerCase();
}

function tokenScore(query: string, candidate: Component): number {
  const q = normalize(query);
  const normalizedFamily = normalize(candidate.family ?? "");
  const normalizedAliases = (candidate.aliases ?? []).map(normalize).filter(Boolean);
  const normalizedMpn = normalize(candidate.mpn ?? "");

  if (normalizedMpn && q === normalizedMpn) {
    return 100;
  }

  if (normalizedAliases.some((alias) => alias === q)) {
    return 95;
  }

  const haystacks = [candidate.name, candidate.description ?? "", candidate.mpn ?? "", ...(candidate.aliases ?? [])]
    .map(normalize)
    .filter(Boolean);

  if (haystacks.some((h) => h === q)) {
    return 100;
  }

  const terms = q.split(/\s+/);
  let hit = 0;
  for (const term of terms) {
    if (haystacks.some((h) => h.includes(term))) {
      hit += 1;
    }
  }

  let score = Math.round((hit / Math.max(terms.length, 1)) * 100);
  if (normalizedFamily && terms.some((term) => term === normalizedFamily)) {
    score = Math.min(100, score + 20);
  }

  return score;
}

function toCandidate(component: Component, matchQuality: number): ComponentCandidate {
  const mpnCertainty = component.mpn ? 90 : 30;
  const metadataCompleteness = component.description && component.family ? 80 : 50;
  const sourceReliability = component.verificationStatus === VerificationState.VERIFIED_RECENT ? 90 : 60;
  const freshness = component.verificationStatus === VerificationState.VERIFIED_STALE ? 40 : 85;

  const confidence = computeConfidenceScore({
    matchQuality,
    sourceReliability,
    freshness,
    mpnCertainty,
    metadataCompleteness,
    compatibilityConfidence: 50,
    urlLiveness: 0,
    stockAvailable: 0,
    freshnessDecay: freshness
  });

  return {
    component: {
      id: component.id,
      name: component.name,
      description: component.description,
      family: component.family,
      mpn: component.mpn,
      verificationStatus: component.verificationStatus
    },
    confidence,
    reason: "Alias/MPN/family heuristic match"
  } satisfies ComponentCandidate;
}

export function resolveComponent(input: string, context: ResolveContext): ComponentCandidate[] {
  const candidates = context.components
    .map((component) => toCandidate(component, tokenScore(input, component)))
    .filter((c) => c.confidence.confidenceScore > 35)
    .sort((a, b) => b.confidence.confidenceScore - a.confidence.confidenceScore);

  return candidates;
}

export function resolveByFamily(family: string, context: ResolveContext): ComponentCandidate[] {
  const normalizedFamily = normalize(family);

  return context.components
    .filter((component) => normalize(component.family ?? "") === normalizedFamily)
    .map((component) => toCandidate(component, 70))
    .sort((a, b) => b.confidence.confidenceScore - a.confidence.confidenceScore);
}
