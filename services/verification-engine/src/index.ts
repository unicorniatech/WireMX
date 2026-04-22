import type { PrismaClient } from "@prisma/client";
import { computeConfidenceScore, computeFreshnessDecay, scoreToVerificationState } from "@wiremx/scoring-engine";
import type { StructuredLogger } from "@wiremx/config";
import { VerificationState } from "@wiremx/shared-types";

export interface VerifyOfferInput {
  supplierOfferId: string;
  url: string;
  expectedMpn?: string;
}

export class VerifyOfferValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VerifyOfferValidationError";
  }
}

export class VerifyOfferNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VerifyOfferNotFoundError";
  }
}

const ALLOWED_HOSTS = [
  "digikey.com",
  "www.digikey.com",
  "mouser.com",
  "mouser.mx",
  "www.mouser.com",
  "www.mouser.mx",
  "mercadolibre.com.mx",
  "articulo.mercadolibre.com.mx"
] as const;

function getAllowedHostname(url: string): string | null {
  try {
    const parsed = new URL(url);
    const isHttp = parsed.protocol === "http:" || parsed.protocol === "https:";
    if (!isHttp) {
      return null;
    }

    return ALLOWED_HOSTS.includes(parsed.hostname as (typeof ALLOWED_HOSTS)[number])
      ? parsed.hostname
      : null;
  } catch {
    return null;
  }
}

function isRedirectStatus(statusCode: number): boolean {
  return [301, 302, 303, 307, 308].includes(statusCode);
}

async function checkUrlLiveness(
  url: string,
  timeoutMs: number = 5000
): Promise<{
  statusCode: number;
  isLive: boolean;
  redirectedToRoot: boolean;
  finalUrl: string;
  domainRejected: boolean;
}> {
  if (!getAllowedHostname(url)) {
    return {
      statusCode: 0,
      isLive: false,
      redirectedToRoot: false,
      finalUrl: url,
      domainRejected: true
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const maxRedirects = 5;
  let currentUrl = url;

  try {
    for (let hop = 0; hop <= maxRedirects; hop += 1) {
      const response = await fetch(currentUrl, {
        method: "HEAD",
        signal: controller.signal,
        redirect: "manual"
      });

      if (isRedirectStatus(response.status)) {
        const location = response.headers.get("location");
        if (!location) {
          clearTimeout(timer);
          return {
            statusCode: response.status,
            isLive: false,
            redirectedToRoot: false,
            finalUrl: currentUrl,
            domainRejected: false
          };
        }

        const nextUrl = new URL(location, currentUrl).toString();
        if (!getAllowedHostname(nextUrl)) {
          clearTimeout(timer);
          return {
            statusCode: response.status,
            isLive: false,
            redirectedToRoot: false,
            finalUrl: nextUrl,
            domainRejected: true
          };
        }

        currentUrl = nextUrl;
        continue;
      }

      if (!getAllowedHostname(currentUrl)) {
        clearTimeout(timer);
        return {
          statusCode: response.status,
          isLive: false,
          redirectedToRoot: false,
          finalUrl: currentUrl,
          domainRejected: true
        };
      }

      clearTimeout(timer);

      const redirectedToRoot = new URL(currentUrl).pathname === "/";
      const isLive = response.ok && !redirectedToRoot;

      return {
        statusCode: response.status,
        isLive,
        redirectedToRoot,
        finalUrl: currentUrl,
        domainRejected: false
      };
    }

    clearTimeout(timer);
    return {
      statusCode: 0,
      isLive: false,
      redirectedToRoot: false,
      finalUrl: currentUrl,
      domainRejected: false
    };
  } catch {
    clearTimeout(timer);
    return {
      statusCode: 0,
      isLive: false,
      redirectedToRoot: false,
      finalUrl: currentUrl,
      domainRejected: false
    };
  }
}

export async function verifyOffer(
  prisma: PrismaClient,
  logger: StructuredLogger,
  input: VerifyOfferInput
) {
  if (!input.supplierOfferId || !input.url) {
    throw new VerifyOfferValidationError("supplierOfferId and url are required");
  }

  logger.info("verification_attempt", {
    supplierOfferId: input.supplierOfferId,
    url: input.url
  });

  const allowedHostname = getAllowedHostname(input.url);
  if (!allowedHostname) {
    logger.warn("url_domain_rejected", {
      supplierOfferId: input.supplierOfferId,
      url: input.url
    });
  }

  const timeoutMs = Number(process.env.URL_VERIFY_TIMEOUT_MS ?? 5000);
  const { statusCode, isLive, redirectedToRoot, finalUrl, domainRejected } = allowedHostname
    ? await checkUrlLiveness(input.url, Number.isFinite(timeoutMs) ? timeoutMs : 5000)
    : { statusCode: 0, isLive: false, redirectedToRoot: false, finalUrl: input.url, domainRejected: true };

  if (domainRejected) {
    logger.warn("url_domain_rejected", {
      supplierOfferId: input.supplierOfferId,
      url: finalUrl
    });
  }

  const offer = await prisma.supplierOffer.findUnique({ where: { id: input.supplierOfferId } });

  if (!offer) {
    throw new VerifyOfferNotFoundError("Supplier offer not found");
  }

  const mpnMatch = input.expectedMpn ? offer.mpn?.toLowerCase() === input.expectedMpn.toLowerCase() : true;
  const hasConflict = Boolean(allowedHostname && !domainRejected && isLive && !mpnMatch);
  const freshnessDecay = computeFreshnessDecay(offer.verifiedAt ?? null);
  const metadataCompleteness = offer.mpn && offer.offerUrl && offer.supplierSku ? 90 : 60;

  const confidence = computeConfidenceScore({
    matchQuality: domainRejected ? 0 : mpnMatch ? 95 : 20,
    sourceReliability: domainRejected ? 0 : isLive ? 95 : 35,
    freshness: domainRejected ? 0 : isLive ? 95 : 20,
    mpnCertainty: domainRejected ? 0 : input.expectedMpn ? (mpnMatch ? 100 : 10) : offer.mpn ? 70 : 30,
    metadataCompleteness,
    compatibilityConfidence: domainRejected ? 0 : 60,
    urlLiveness: isLive ? 100 : 0,
    stockAvailable: offer.stockQuantity && offer.stockQuantity > 0 ? 100 : 0,
    freshnessDecay
  });

  const derivedState = scoreToVerificationState(confidence.confidenceScore, hasConflict);
  const verificationState = (domainRejected || !allowedHostname)
    ? VerificationState.UNVERIFIED_SUGGESTION
    : derivedState;
  const confidenceScore = confidence.confidenceScore;

  const verifiedAt = new Date();

  const updatedOffer = await prisma.supplierOffer.update({
    where: { id: input.supplierOfferId },
    data: {
      verificationStatus: verificationState,
      confidenceScore,
      verifiedAt,
      offerUrl: finalUrl
    }
  });

  await prisma.verificationEvent.create({
    data: {
      supplierOfferId: input.supplierOfferId,
      componentId: offer.componentId,
      eventType: "offer_verification",
      source: "verification-engine",
      success: verificationState === VerificationState.VERIFIED_RECENT,
      verificationState,
      message: `statusCode=${statusCode}; mpnMatch=${mpnMatch}; isLive=${isLive}`,
      verifiedAt,
      rawPayload: {
        statusCode,
        isLive,
        redirectedToRoot,
        finalUrl,
        domainRejected,
        hasConflict,
        allowedHostname,
        mpnMatch,
        url: input.url,
        expectedMpn: input.expectedMpn,
        confidence: confidence.explanation
      }
    }
  });

  logger.info("verification_complete", {
    supplierOfferId: input.supplierOfferId,
    verificationState,
    confidenceScore
  });

  return {
    updatedOffer,
    verificationState,
    statusCode,
    isLive,
    redirectedToRoot,
    mpnMatch,
    verifiedAt
  };
}
