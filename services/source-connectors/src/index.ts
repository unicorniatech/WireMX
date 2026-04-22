import { DigikeyConnector } from "./connectors/digikey.connector.js";
import { MercadolibreConnector } from "./connectors/mercadolibre.connector.js";
import { MouserConnector } from "./connectors/mouser.connector.js";

export * from "./types.js";
export * from "./base.js";

export interface ConnectorEnvConfig {
  DIGIKEY_CLIENT_ID?: string;
  DIGIKEY_CLIENT_SECRET?: string;
  MOUSER_API_KEY?: string;
  ML_CLIENT_ID?: string;
  ML_CLIENT_SECRET?: string;
  URL_VERIFY_TIMEOUT_MS?: number;
}

export function getDefaultConnectors(env: ConnectorEnvConfig) {
  return [new DigikeyConnector(env), new MouserConnector(env), new MercadolibreConnector(env)];
}
