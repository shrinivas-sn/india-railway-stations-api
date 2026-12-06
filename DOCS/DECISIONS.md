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
