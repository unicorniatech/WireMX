# CASCADE Connector Integration Report v1

## Date
2026-04-22

## Scope
Implemented real API connector bodies for DigiKey, Mouser, and MercadoLibre with graceful fallback behavior, URL allowlist enforcement for `getOfferDetails`, and connector-result persistence in `part-resolver`.

## Live vs Stub-Fallback Status
| Connector | Live mode trigger | Current runtime mode (this validation) | Notes |
|---|---|---|---|
| DigiKey | `DIGIKEY_CLIENT_ID` + `DIGIKEY_CLIENT_SECRET` present | Stub fallback | Logs `digikey_connector_unconfigured` and returns deterministic stub payloads when credentials are absent. |
| Mouser | `MOUSER_API_KEY` present | Stub fallback | Logs `mouser_connector_unconfigured` and returns deterministic stub payloads when key is absent. |
| MercadoLibre | `ML_CLIENT_ID` + `ML_CLIENT_SECRET` present | Stub fallback | Logs `mercadolibre_connector_unconfigured` and returns deterministic stub payloads when credentials are absent. |

## What Was Implemented
1. **Environment extension**
   - Added optional connector credential keys and `URL_VERIFY_TIMEOUT_MS` to config schema.
   - Added corresponding entries to `.env.example`.

2. **Connector runtime wiring**
   - `getDefaultConnectors(env)` now accepts runtime config and passes it into each connector constructor.
   - Updated callers (part-resolver and supplier-sync) accordingly.

3. **URL allowlist utility**
   - Added `services/source-connectors/src/url-guard.ts` and enforced it in all `getOfferDetails` methods.

4. **Real connector implementations**
   - DigiKey: OAuth2 client credentials token cache + refresh, keyword search endpoint, product details endpoint, HEAD verification with timeout, retry/backoff (1s/2s/4s), safe error return.
   - Mouser: API key request flow via body + query key, keyword and part-number search endpoints, HEAD verification with timeout, retry/backoff, safe error return.
   - MercadoLibre: OAuth2 client credentials token cache + refresh, site search endpoint with query-title filtering, resolve via search, HEAD verification with timeout, retry/backoff, safe error return.

5. **Persistence of connector results**
   - In `GET /components/search`, when DB offers are absent and connector offers are returned, each offer is upserted into `supplier_offers` and logged as `connector_offer_persisted`.

## Validation Evidence
- `pnpm typecheck` passes across workspace.
- `GET /components/search?q=esp32` returns `200` and includes stub fallback rows with `rawPayload.source = "stub"` when credentials are absent.
- Unconfigured connector events observed during simulation run:
  - `digikey_connector_unconfigured`
  - `mouser_connector_unconfigured`
  - `mercadolibre_connector_unconfigured`
- Service remains available (no connector-related 500s in fallback path).

## API Quirks / Integration Notes
1. **DigiKey**
   - Endpoint fields can vary (`Products`, `Product`, `StandardPricing`); mapping defensively guards for absent arrays.
   - Product URL-to-part extraction for `getOfferDetails` is heuristic and may miss some URLs.

2. **Mouser**
   - `Availability` and `PriceBreaks[].Price` are often non-normalized strings; parsing removes non-numeric characters.
   - `SearchResults` wrappers can vary; mapping handles missing arrays as empty.

3. **MercadoLibre**
   - MPN is not reliably returned by listings; connector uses query/mpn input as best-effort MPN as designed.
   - OAuth client-credential behavior may vary by app configuration; failures degrade cleanly to empty results or fallback path.

## Recommended Hardening Next
1. Add per-connector integration tests with recorded fixture payloads for mapping stability.
2. Add jitter and status-code-aware retry policy (e.g., retry 429/5xx only).
3. Improve DigiKey URL part extraction with stricter catalog URL pattern handling.
4. Add explicit telemetry counters for `live_call`, `stub_fallback`, and `fetch_failed` per connector.
5. Add a scheduled reconciliation job to refresh/upsert connector offers and track freshness drift.
