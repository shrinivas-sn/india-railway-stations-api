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
