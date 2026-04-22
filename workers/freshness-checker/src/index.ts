import { PrismaClient } from "@prisma/client";
import { createLogger, loadEnv } from "@wiremx/config";
import { computeFreshnessDecay } from "@wiremx/scoring-engine";
import { VerificationState } from "@wiremx/shared-types";

export interface FreshnessCheckOptions {
  staleAfterHours?: number;
}

export async function runFreshnessChecker(
  prisma: PrismaClient,
  logger = createLogger(loadEnv().LOG_LEVEL),
  options: FreshnessCheckOptions = {}
) {
  const env = loadEnv();
  const staleAfterHours = options.staleAfterHours ?? env.FRESHNESS_TTL_HOURS;
  const staleDate = new Date(Date.now() - staleAfterHours * 60 * 60 * 1000);

  const staleOffers = await prisma.supplierOffer.findMany({
    where: {
      verifiedAt: { lt: staleDate },
      verificationStatus: VerificationState.VERIFIED_RECENT
    }
  });

  for (const offer of staleOffers) {
    const previousScore = offer.confidenceScore;
    const newScore = computeFreshnessDecay(offer.verifiedAt, staleAfterHours);
    const ageHours = offer.verifiedAt
      ? Number(((Date.now() - offer.verifiedAt.getTime()) / (60 * 60 * 1000)).toFixed(2))
      : null;

    await prisma.supplierOffer.update({
      where: { id: offer.id },
      data: {
        verificationStatus: VerificationState.VERIFIED_STALE,
        confidenceScore: newScore
      }
    });

    await prisma.verificationEvent.create({
      data: {
        supplierOfferId: offer.id,
        componentId: offer.componentId,
        eventType: "freshness_revalidation",
        source: "freshness-checker",
        success: true,
        verificationState: VerificationState.VERIFIED_STALE,
        message: `Marked stale after ${staleAfterHours}h`,
        rawPayload: { previousScore, newScore, staleAfterHours, ageHours }
      }
    });

    logger.info("freshness_decay_applied", {
      supplierOfferId: offer.id,
      previousScore,
      newScore,
      ageHours
    });

    logger.info("verification_attempt", {
      worker: "freshness-checker",
      supplierOfferId: offer.id,
      previousStatus: offer.verificationStatus,
      newStatus: VerificationState.VERIFIED_STALE,
      newScore
    });
  }

  return {
    processed: staleOffers.length,
    staleAfterHours
  };
}

if (process.argv[1]?.includes("index.ts")) {
  const prisma = new PrismaClient();
  const logger = createLogger(loadEnv().LOG_LEVEL);

  runFreshnessChecker(prisma, logger)
    .then((result) => logger.info("freshness_checker_complete", result))
    .catch((error) => logger.error("freshness_checker_failed", { error: String(error) }))
    .finally(async () => {
      await prisma.$disconnect();
    });
}
