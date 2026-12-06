# Decisions — India Railway Station Directory API

## D-LIC — Licence and Duplication Gate (2026-12-06)

- **Decision:** **`go`** — Dual permissive open-data sources: `datameet/railways` (`License: CC0`) and `IamYVJ/Indian_Railway_Stations_JSON` (`MIT License`).

### 1. Licence Evidence (`research/railway-station-directory.md`, verified 2026-12-06)
- `https://github.com/datameet/railways/blob/master/README.md`: `License: CC0` (`stations.json` FeatureCollection with `code`, `name`, `zone`, `state`, `address`, Point coordinates).
- `https://github.com/IamYVJ/Indian_Railway_Stations_JSON/blob/master/LICENSE`: `MIT License` (`railwayStationsList.json` code & name directory).

### 2. Duplication Check (`research/railway-station-directory.md`)
- `public-apis/public-apis` README: `0` matches for `railway` or `irctc`.
- `jsonly.vercel.app/api/india/railway-stations`: covers only ~35% of fields (`stnCode`, `stnName`, `stnCity` — no `zone`, `state`, coordinates) and states no licence.
- `chirag127/india-railway-stations-api`: archived `157`-byte placeholder stub.
- `eRail` / `RailRadar`: keyed APIs (`competitor_bar` fail).
- `datameet` / `IamYVJ` / Kaggle / Wikidata (`9,505` stations): raw files / SPARQL only, no hosted REST API.

## D-DESIGN — Endpoints, Storage & Portal (2026-12-06 — Awaiting Owner Input 6)

- **Approval state:** **Approved by owner (2026-12-06):** `"Approve all three designs (Phases 6, 8, and 9)"`. (`IDEA-LOG.md` moved to `design-approved`).

### Endpoints (`/v1`, CORS `*`, envelope `{ status, count, meta, data }`)

| Method & Path | Params | Behavior |
|---|---|---|
| `GET /health` | — | Health check |
| `GET /v1/stations` | `q`, `zone`, `state`, `has_coordinates` (`true` \| `false`), `limit` (default `20`, max `100`), `offset` | Search & filter Indian railway stations (`400` on invalid params or `limit > 100`) |
| `GET /v1/stations/nearby` | `lat`, `lon`, `km` (default `10`, max `50`) | Haversine search over `8,697` stations with coordinates (`400` if `km > 50`) |
| `GET /v1/stations/:code` | `:code` (case-insensitive station code e.g. `NDLS`, `BDHL`) | Lookup station by code (`404` if unknown) |
| `GET /v1/zones` | — | Distinct railway zones with station counts |
| `GET /v1/meta` | — | Merged dataset totals & upstream source citations |

### Storage, Attribution & Portal
- **Storage:** Committed JSON (`data/stations.json`, measured `4.06 MB` across `10,758` merged stations; D5).
- **Attribution:** `"Data: DataMeet Railways (CC0-1.0) and IamYVJ Indian Railway Stations (MIT)."`
- **Portal pages (`CONVENTIONS.md`):** `/`, `/docs`, `/playground`, `/guides`, `/status`, `/about`.
- **Owner sign-off:** Approved by owner on `2026-12-06` (`"Approve all three designs (Phases 6, 8, and 9)"`).

## D-AUDIT — Production Readiness & Non-Fixture Spot-Checks (2026-12-06)

- **Decision:** **`prod-audit-passed`**
- **Automated Verification (`SITE_URL=https://india-railway-stations-api.vercel.app`):**
  - `npm run verify` exited `0` (ingest + backend tests, SSR render test, Vite build + prerender of 8 routes + `404.html`, dist check, and `verify-seo` `0 errors, 0 warnings`).
  - `real-data-gate.js` returned `PASS (0 finding(s))`.
  - `manifest.js validate` exited `0`.
- **Non-Fixture Side-by-Side Spot-Checks vs Live `datameet/railways/stations.json`:**
  1. `MAS` (`CHENNAI CENTRAL`, `lat: 13.0847613, lon: 80.27485630000001`): exact match with live DataMeet GeoJSON.
  2. `PUNE` (`PUNE JN`, `lat: 18.529378, lon: 73.873086`): exact match with live DataMeet GeoJSON.
  3. `ADI` (`AHMEDABAD JN`, `lat: 23.025515, lon: 72.601516`): exact match with live DataMeet GeoJSON.
- **8-Dimension Audit & Remediation Summary:**
  - Resolved all `prod-auditor` findings: full OpenAPI query/path parameter & 429 specs in `geo.mjs`, filtered `?`/`UNASSIGNED` zones accurately in UI + `zone=UNASSIGNED` query support in `stations-service.js`, raw-distance Haversine sorting before rounding, visible `limit` control for `/v1/stations/nearby` in `PlaygroundPage`, `guidesData.js` null-zone accuracy, bug/data-error section on `AboutPage`, and `role="alert"` / `aria-live="polite"`.

## D-ENRICH — Filling Missing Zones and States (2026-12-06)

- **Why:** upstream had no zone for 6,406 stations and no state for 6,361, including `NDLS`, `HWH` and `MAS`.
- **Zone:** from the station's railway division on Wikidata (CC0). South Coast Railway (`SCoR`, from 1 June 2026) replaces `SCR`/`ECoR` for the sections it took over; the Waltair split follows the Cabinet note of 7 Feb 2025 (PIB 2100854).
- **State:** from Natural Earth 10m boundaries (public domain), only when no other state is within 5 km. Against 3,985 stations with a known state this agrees on 3,866; 73 of the 119 others are Telangana stations upstream still lists under Andhra Pradesh, which are corrected.
- **Result:** 1,514 stations without a zone and 1,364 without a state. They stay `null`.
- **Refresh:** `ingest/reference/*.json` is committed and rebuilt by hand with `ingest/build-reference.js`.
