# Candidate: Indian Railway Station Directory & Code Lookup API

Date: 2026-10-15
Researched by: api-idea-scout (discovery mode)

## Idea

A keyless REST API serving India's railway station directory — ~8,000 stations with
station codes, names, zones, divisions, states, and coordinates. Useful for travel apps,
logistics platforms, and autocomplete fields.

## Data source

- DataMeet `railways` repo on GitHub: `stations.json` with codes, names, zones, coordinates.
  CC-BY licensed.
- data.gov.in: Transport infrastructure datasets under GODL.
- `IamYVJ/Indian_Railway_Stations_JSON`: Clean JSON file, MIT licensed.

## License findings

Multiple open-licensed datasets exist (CC-BY, MIT, GODL).

Criterion 1: **pass**.

## Duplication check

- **eRail API (`api.erail.in`)**: Comprehensive Indian Railways data including station
  lists, train schedules, routes. Free developer program with API key.
- **RapidAPI**: Multiple Indian Railway wrappers with free tiers.
- **GitHub**: `AniCrad/indian-rail-api` (Node.js), `datameet/railways` (GeoJSON), and
  multiple static JSON datasets.
- **public-apis/public-apis**: Already lists "IRCTC" and railway-related entries.
- Station code data is static (rarely changes), so the static JSON repos on GitHub
  already solve the use case adequately.

Criterion 2: **fail** — eRail API and multiple GitHub datasets/wrappers already cover this.

## Verdict: no-go

Criterion 2 is a clear fail. The space has existing API providers and well-maintained
open-source datasets.


## Re-check 05/12/2026 — competitor rules v2

### Competitor search

| Source | Query | Result count | Note |
|---|---|---|---|
| public-apis README (raw, 05/12) | `railway`, `irctc` | 0 hits | the older note's claim that public-apis lists IRCTC/railway entries is not borne out by the current README |
| public-apis.io / publicapis.io | `indian-railways-api` page | 200 | page exists, content not read |
| Web search | "India railway station code API free keyless JSON" | 17 results | JSONly (keyless), RailRadar (keyed), eRail (keyed), railway-api npm (wraps keyed railwayapi.com) |
| Marketplaces | Zyla Labs listing seen in web search; RapidAPI/Postman | not searched | JS-rendered |
| Official API | `apisetu.gov.in` | home 200, no railway station listing checked | |
| GitHub repos | `indian railway station api` | 21 | none relevant above 3 stars |
| GitHub repos | `railway stations india json` | 9 | IamYVJ/Indian_Railway_Stations_JSON (MIT, pushed 14/11/2026), datameet/railways (last commit 08/08/2016) |
| GitHub repos (stars) | `indian railway stations` | 2 hits >10 stars | RailVani 71 (not a station API) |
| GitHub MCP | `indian railway mcp` | 28 | amith-vp/indian-railway-mcp (28 stars, 30/04/2025), rajprem4214/indian-railways-mcp (14/04/2025) |
| npm | `indian railway stations` | 3,592 | |
| npm | `railway station code india` | 2,203,848 (loose, meaningless) | |
| Hugging Face datasets | `indian railway` | 0 | |
| PyPI, Kaggle, Wikidata | not searched | not scriptable / budget | |

### Competitor table

| Name | URL | Free/paid | Keyless/keyed | Last update | v1 coverage | How verified |
|---|---|---|---|---|---|---|
| JSONly railway-stations | https://jsonly.vercel.app/api/india/railway-stations | free | keyless, `limit` default 10 | repo pushed 20/01/2026, 1 star, no licence stated | about 35%: code, name, city only; no zone, division, state, coordinates | curl 05/12/2026 |
| IamYVJ/Indian_Railway_Stations_JSON | https://github.com/IamYVJ/Indian_Railway_Stations_JSON | free (MIT) | dataset only, no hosted API | 14/11/2026 | codes and names (fields not checked) | gh api |
| datameet/railways | https://github.com/datameet/railways | free | GeoJSON file, no API | 08/08/2016 | code, name, zone, state, coordinates (partial coordinates) | raw file fetched, gh api |
| eRail / RailRadar | https://erail.in, https://railradar.in | free tier | keyed | n/a | n/a | web search; eRail root 200, API host not reachable |

Verification (curl 05/12/2026): `GET https://jsonly.vercel.app/api/india/railway-stations?station=NDLS` -> HTTP 200, `{"success":true,"total":1,"limit":10,"offset":0,"hasMore":false,"data":[{"stnCode":"NDLS","stnName":"New Delhi","stnCity":"New Delhi"}]}`. Its docs say write routes are in-memory only.

Also: `https://raw.githubusercontent.com/datameet/railways/master/stations.json` -> HTTP 200, GeoJSON FeatureCollection with `code`, `name`, `zone`, `state`, `address`, some features with null geometry.

## Demand

none found. Searched GitHub issues (`railway station codes json api`, 350 hits, first hits unrelated). No issue, Stack Overflow or forum post asking for a keyless station API was verified.

## Differentiator

Gap exists on paper: the only hosted keyless API (JSONly) covers about 35% of the v1 fields (no zone, state, coordinates) and states no licence; the fuller datasets are files with no hosted API. Under step 7 that is a valid partial / no-licence / dataset-only gap, but no demand signal was found and the data is static, so the dataset repos serve developers directly.

Criterion 2 re-score: **unconfirmed** (gap, no demand signal). The old `fail` was reasoned from eRail being keyed and unverified claims; the log's reason (public-apis lists railway entries) did not hold on the live README.

---

## Re-score 06/12/2026 — rules.json

### Unblock attempts & missing search log completion
- Verified licences on exact GitHub sources:
  - `https://github.com/datameet/railways/blob/master/README.md` (`License: CC0`; fetched real records from `stations.json`: `BDHL` Badhal, `KHH` KICHHA, `PRGD` Perungudi).
  - `https://github.com/IamYVJ/Indian_Railway_Stations_JSON/blob/master/LICENSE` (`MIT License`; fetched real records from `railwayStationsList.json`: `9BP3`, `ACAB`, `ABB`).
- Completed missing competitor searches:
  - `gh search repos "india railway stations api"` -> `chirag127/india-railway-stations-api` (archived, `2026-12-02`). Verified live `https://gh.oriz.in/india-railway-stations-api/api/v1/data.json` -> HTTP `200`, 157-byte stub (`[{"id": "india-railway-stations", "name": "Indian Railway Stations", "status": "scaffold", "source": "IRCTC / RailYatri open data"}]`).
  - PyPI `indian-railways`: 404 Not Found.
  - Wikidata SPARQL (`wdt:P31 wd:Q55488 ; wdt:P17 wd:Q668`): `9,505` items (SPARQL/dataset only, no REST API).
  - Kaggle (`site:kaggle.com "indian railway stations"`): static CSV datasets only.

## Verdict 06/12/2026: go

- Under `rules.json`, demand ranks ideas and never blocks (`is_gate: false`).
- Hard gates: Licence `pass` (CC0 + MIT), Competitor `pass` (`JSONly` covers ~35% with no licence; `chirag127` is a placeholder stub; `datameet`/`IamYVJ`/Kaggle/Wikidata are raw files/SPARQL with no hosted REST API), Real records `pass`.
- **Ranking score (rules.json):** `gap_strength=1` (3) + `demand=0` (0) + `data_quality=2` (4) + `scope_small=1` (1) + `cadence_cronable=1` (1) = **9 / 21**.
- Moved to `shortlisted` under `## Ready to build`.
