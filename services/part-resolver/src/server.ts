import express, { type Request, type Response } from "express";
import { PrismaClient, type Prisma } from "@prisma/client";
import { resolveComponent } from "@wiremx/component-graph";
import { checkCompatibility, type CompatibilityRuleSource } from "@wiremx/compatibility-engine";
import { createLogger, loadEnv } from "@wiremx/config";
import { computeConfidenceScore, computeFreshnessDecay } from "@wiremx/scoring-engine";
import {
  CompatibilityStatus,
  VerificationState,
  type Component
} from "@wiremx/shared-types";
import { getDefaultConnectors, type ConnectorOfferPayload } from "@wiremx/source-connectors";
import {
  VerifyOfferNotFoundError,
  VerifyOfferValidationError,
  verifyOffer
} from "@wiremx/verification-engine";

const env = loadEnv();
const logger = createLogger(env.LOG_LEVEL);
const prisma = new PrismaClient();
const connectors = getDefaultConnectors(env);

const app = express();
app.use(express.json());

function isStubMarked(rawPayload: unknown): boolean {
  if (!rawPayload || typeof rawPayload !== "object") {
    return false;
  }

  const source = (rawPayload as { source?: unknown }).source;
  return source === "stub";
}

function mapCompatibilityStatus(status: "COMPATIBLE" | "WARNING" | "CONFLICT"): CompatibilityStatus {
  if (status === "CONFLICT") {
    return CompatibilityStatus.Conflict;
  }

  if (status === "WARNING") {
    return CompatibilityStatus.Warning;
  }

  return CompatibilityStatus.Compatible;
}

function parseVoltageRange(rawVoltage: unknown): { min: number; max: number } {
  if (typeof rawVoltage !== "string") {
    return { min: 2.7, max: 5.5 };
  }

  const matches = rawVoltage.match(/\d+(?:\.\d+)?/g) ?? [];
  const values = matches.map((value) => Number(value)).filter((value) => Number.isFinite(value));
  if (values.length === 0) {
    return { min: 2.7, max: 5.5 };
  }

  if (values.length === 1) {
    return { min: values[0], max: values[0] };
  }

  return {
    min: Math.min(values[0], values[1]),
    max: Math.max(values[0], values[1])
  };
}

function toSupportedInterface(rawInterfaces: unknown): "I2C" | "SPI" | "UART" | "ADC" | "GPIO" {
  const normalized = Array.isArray(rawInterfaces) ? rawInterfaces.map((value) => String(value).toUpperCase()) : [];
  if (normalized.includes("I2C")) {
    return "I2C";
  }
  if (normalized.includes("SPI")) {
    return "SPI";
  }
  if (normalized.includes("UART") || normalized.includes("USB")) {
    return "UART";
  }
  if (normalized.includes("ADC")) {
    return "ADC";
  }
  return "GPIO";
}

function mapCompatibilityConfidence(status: CompatibilityStatus): number {
  if (status === CompatibilityStatus.Conflict) {
    return 5;
  }

  if (status === CompatibilityStatus.Warning) {
    return 55;
  }

  return 90;
}

const CONFLICT_CONFIDENCE_CAP = 35;

async function getActiveCompatibilityRules(): Promise<CompatibilityRuleSource[]> {
  const rows = await prisma.compatibilityRule.findMany({ where: { active: true } });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    statusOnFail: mapCompatibilityStatus(row.statusOnFail),
    expression: row.expression,
    active: row.active
  }));
}

app.get("/components/search", async (req: Request, res: Response) => {
  const query = String(req.query.q ?? "").trim();

  if (!query) {
    res.status(400).json({ error: "Query parameter q is required" });
    return;
  }

  const components = await prisma.component.findMany({ take: 150 });
  const normalizedComponents: Component[] = components.map((component) => ({
    ...component,
    verificationStatus: VerificationState[component.verificationStatus as keyof typeof VerificationState]
  }));

  const candidates = resolveComponent(query, { components: normalizedComponents });
  const componentById = new Map(normalizedComponents.map((component) => [component.id, component]));
  const activeRules = await getActiveCompatibilityRules();

  const enriched = await Promise.all(
    candidates.slice(0, 10).map(async (candidate) => {
      logger.info("confidence_computation", {
        componentId: candidate.component.id,
        score: candidate.confidence.confidenceScore,
        explanation: candidate.confidence.explanation
      });

      const dbOffers = await prisma.supplierOffer.findMany({
        where: { componentId: candidate.component.id },
        orderBy: { updatedAt: "desc" }
      });

      const realDbOffers = dbOffers.filter((offer) => !isStubMarked(offer.rawPayload));
      const responseDbOffers = realDbOffers.slice(0, 5);
      const bestOffer = realDbOffers[0] ?? null;

      const matchQuality = candidate.confidence.explanation.matchQuality;
      const urlLiveness = 0;
      const stockAvailable = bestOffer?.stockQuantity && bestOffer.stockQuantity > 0 ? 100 : 0;
      const freshnessDecay = bestOffer?.verifiedAt ? computeFreshnessDecay(bestOffer.verifiedAt) : 0;
      const sourceComponent = componentById.get(candidate.component.id);
      const rawPayload = sourceComponent?.rawPayload && typeof sourceComponent.rawPayload === "object"
        ? sourceComponent.rawPayload as Record<string, unknown>
        : {};
      const voltageRange = parseVoltageRange(rawPayload.voltage);
      const compatibility = checkCompatibility({
        controllerVoltage: 3.3,
        partMinVoltage: voltageRange.min,
        partMaxVoltage: voltageRange.max,
        logicLevel: "3V3",
        interface: toSupportedInterface(rawPayload.interface),
        requiredDriver: null,
        availableDrivers: [],
        controllerLogicLevel: "3.3V",
        partLogicLevel: typeof rawPayload.logic_level === "string" ? rawPayload.logic_level : null,
        partFamily: candidate.component.family ?? null,
        partMpn: candidate.component.mpn ?? null,
        partPackage: typeof rawPayload.package === "string" ? rawPayload.package : null,
        supplyVoltage: 3.3,
        supplyInputVoltage: 3.3,
        busI2cDuplicateAddress: false,
        busI2cAddressNotDefined: false,
        busSpiDevices: 1,
        busSpiCsPins: 1,
        busOneWirePullupOhms: 4700,
        bomUsesBreadboard: true,
        assemblyBreadboardDirect: false,
        motorsTotalCurrentA: 0,
        driverMpn: candidate.component.mpn ?? null
      }, { rules: activeRules });

      const compatibilityConfidence = mapCompatibilityConfidence(compatibility.status);

      const confidence = computeConfidenceScore({
        matchQuality,
        sourceReliability: candidate.component.verificationStatus === VerificationState.VERIFIED_RECENT ? 90 : 60,
        freshness: freshnessDecay,
        mpnCertainty: candidate.component.mpn ? 90 : 30,
        metadataCompleteness: candidate.component.description && candidate.component.family ? 80 : 50,
        compatibilityConfidence,
        urlLiveness,
        stockAvailable,
        freshnessDecay
      });

      const cappedConfidenceScore = compatibility.status === CompatibilityStatus.Conflict
        ? Math.min(confidence.confidenceScore, CONFLICT_CONFIDENCE_CAP)
        : confidence.confidenceScore;

      let connectorOffers: ConnectorOfferPayload[] = [];
      if (responseDbOffers.length === 0) {
        connectorOffers = (
          await Promise.all(
            connectors.map(async (connector) => {
              try {
                return await connector.searchParts(query);
              } catch (error) {
                logger.error("connector_failure", {
                  connector: connector.name,
                  error: error instanceof Error ? error.message : String(error)
                });
                return [];
              }
            })
          )
        ).flat();

        const persistableConnectorOffers = connectorOffers.filter((offer) => !isStubMarked(offer.rawPayload));

        if (persistableConnectorOffers.length > 0) {
          await Promise.all(
            persistableConnectorOffers.map(async (offer) => {
              await prisma.supplierOffer.upsert({
                where: { id: `${offer.supplier}_${offer.mpn}_${candidate.component.id}` },
                create: {
                  id: `${offer.supplier}_${offer.mpn}_${candidate.component.id}`,
                  componentId: candidate.component.id,
                  supplier: offer.supplier,
                  supplierSku: offer.supplierSku,
                  mpn: offer.mpn,
                  offerUrl: offer.offerUrl,
                  currency: offer.currency,
                  unitPrice: offer.unitPrice,
                  stockQuantity: offer.stockQuantity,
                  verificationStatus: "UNVERIFIED_SUGGESTION",
                  confidenceScore: 0,
                  rawPayload: offer.rawPayload as Prisma.InputJsonValue
                },
                update: {
                  unitPrice: offer.unitPrice,
                  stockQuantity: offer.stockQuantity,
                  offerUrl: offer.offerUrl,
                  rawPayload: offer.rawPayload as Prisma.InputJsonValue,
                  updatedAt: new Date()
                }
              });

              logger.info("connector_offer_persisted", {
                componentId: candidate.component.id,
                supplier: offer.supplier,
                mpn: offer.mpn
              });
            })
          );
        }
      }

      return {
        ...candidate,
        confidence: {
          ...confidence,
          confidenceScore: cappedConfidenceScore,
          explanation: {
            ...confidence.explanation,
            weightedTotal: Number(Math.min(confidence.explanation.weightedTotal, cappedConfidenceScore).toFixed(2))
          }
        },
        compatibilityStatus: compatibility.status,
        compatibilityChecks: compatibility.checks,
        compatibilityWarnings: compatibility.checks.filter((check) => check.status !== CompatibilityStatus.Compatible),
        verificationStatus: candidate.component.verificationStatus,
        offerSlots: responseDbOffers.length > 0 ? responseDbOffers : connectorOffers
      };
    })
  );

  res.json({
    query,
    count: enriched.length,
    candidates: enriched
  });
});

app.get("/components/:id", async (req: Request, res: Response) => {
  const component = await prisma.component.findUnique({ where: { id: req.params.id } });
  if (!component) {
    res.status(404).json({ error: "Component not found" });
    return;
  }

  res.json(component);
});

app.get("/offers/:componentId", async (req: Request, res: Response) => {
  const offers = await prisma.supplierOffer.findMany({ where: { componentId: req.params.componentId } });
  res.json({ componentId: req.params.componentId, offers });
});

app.post("/verify-offer", async (req: Request, res: Response) => {
  const { supplierOfferId, url, expectedMpn } = req.body as {
    supplierOfferId?: string;
    url?: string;
    expectedMpn?: string;
  };

  if (!supplierOfferId || !url) {
    res.status(400).json({ error: "supplierOfferId and url are required" });
    return;
  }

  try {
    const result = await verifyOffer(prisma, logger, { supplierOfferId, url, expectedMpn });
    res.json(result);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    logger.error("verify_offer_failed", {
      supplierOfferId,
      url,
      expectedMpn,
      error: errorMessage
    });

    if (error instanceof VerifyOfferValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }

    if (error instanceof VerifyOfferNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }

    res.status(500).json({ error: "verify_offer_failed" });
  }
});

app.get("/compatibility/check", async (req: Request, res: Response) => {
  const rules = await getActiveCompatibilityRules();
  const result = checkCompatibility({
    controllerVoltage: Number(req.query.controllerVoltage ?? 3.3),
    partMinVoltage: Number(req.query.partMinVoltage ?? 2.7),
    partMaxVoltage: Number(req.query.partMaxVoltage ?? 5.5),
    logicLevel: String(req.query.logicLevel ?? "3V3") === "5V" ? "5V" : "3V3",
    interface: (["I2C", "SPI", "UART", "ADC", "GPIO"].includes(String(req.query.interface))
      ? String(req.query.interface)
      : "I2C") as "I2C" | "SPI" | "UART" | "ADC" | "GPIO",
    requiredDriver: req.query.requiredDriver ? String(req.query.requiredDriver) : null,
    availableDrivers: String(req.query.availableDrivers ?? "").split(",").filter(Boolean),
    controllerLogicLevel: String(req.query.logicLevel ?? "3V3") === "5V" ? "5V" : "3.3V",
    partLogicLevel: req.query.partLogicLevel ? String(req.query.partLogicLevel) : null,
    partFamily: req.query.partFamily ? String(req.query.partFamily) : null,
    partMpn: req.query.partMpn ? String(req.query.partMpn) : null,
    partPackage: req.query.partPackage ? String(req.query.partPackage) : null,
    supplyVoltage: Number(req.query.supplyVoltage ?? req.query.controllerVoltage ?? 3.3),
    supplyInputVoltage: Number(req.query.supplyInputVoltage ?? req.query.controllerVoltage ?? 3.3),
    busI2cDuplicateAddress: String(req.query.busI2cDuplicateAddress ?? "false") === "true",
    busI2cAddressNotDefined: String(req.query.busI2cAddressNotDefined ?? "false") === "true",
    busSpiDevices: Number(req.query.busSpiDevices ?? 1),
    busSpiCsPins: Number(req.query.busSpiCsPins ?? 1),
    busOneWirePullupOhms: Number(req.query.busOneWirePullupOhms ?? 4700),
    bomUsesBreadboard: String(req.query.bomUsesBreadboard ?? "false") === "true",
    assemblyBreadboardDirect: String(req.query.assemblyBreadboardDirect ?? "false") === "true",
    motorsTotalCurrentA: Number(req.query.motorsTotalCurrentA ?? 0),
    driverMpn: req.query.driverMpn ? String(req.query.driverMpn) : null
  }, { rules });

  if (result.status !== "Compatible") {
    logger.warn("rule_conflict", { status: result.status, checks: result.checks });
  }

  res.json(result);
});

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", verificationStateDefaults: Object.values(VerificationState) });
});

app.listen(env.PORT, () => {
  logger.info("part_resolver_started", { port: env.PORT });
});
