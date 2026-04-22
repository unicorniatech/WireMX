import { createLogger, loadEnv } from "@wiremx/config";
import { getDefaultConnectors } from "@wiremx/source-connectors";

export async function runSupplierSyncSimulation(query = "temperature sensor") {
  const env = loadEnv();
  const logger = createLogger(env.LOG_LEVEL);
  const connectors = getDefaultConnectors(env);

  logger.info("supplier_sync_start", { query, connectorCount: connectors.length });

  for (const connector of connectors) {
    try {
      const offers = await connector.searchParts(query);
      logger.info("supplier_sync_simulation", {
        connector: connector.name,
        simulatedOfferCount: offers.length
      });
    } catch (error) {
      logger.error("connector_failure", {
        connector: connector.name,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }

  logger.info("supplier_sync_complete", { query });
}

if (process.argv[1]?.includes("index.ts")) {
  runSupplierSyncSimulation().catch((error) => {
    const logger = createLogger(loadEnv().LOG_LEVEL);
    logger.error("supplier_sync_failed", { error: String(error) });
  });
}
