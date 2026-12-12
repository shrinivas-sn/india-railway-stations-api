# India Railway Station Directory API

Keyless JSON REST API serving over 10,000 Indian railway station codes, zones, states, and coordinates merged from DataMeet Railways (CC0-1.0) and IamYVJ Indian Railway Stations (MIT). Missing zones come from Wikidata railway divisions (CC0) and missing states from Natural Earth boundaries (public domain); `zone_source` and `state_source` on each record say which.

## Endpoints

- `GET /health` — operational readiness, station counts, and endpoint list (`no-store`)
- `GET /v1/stations` — filter stations (`q`, `zone`, `state`, `has_coordinates`, `limit` default `20` max `100`, `offset`)
- `GET /v1/stations/nearby` — Haversine proximity search (`lat`, `lon`, `km` default `10` max `50`, `limit`) over the geocoded stations
- `GET /v1/stations/:code` — single station lookup by code (for example `NDLS`, `CSTM`, `CSMT`, `SBC`, `HWH`)
- `GET /v1/zones` — railway zone summary counts (18 zones plus an `UNASSIGNED` bucket)
- `GET /v1/meta` — upstream sources, attribution, counts, and covered state count

## Attribution

Data: DataMeet Railways (CC0-1.0), IamYVJ Indian Railway Stations (MIT), Wikidata (CC0) and Natural Earth (public domain).

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](https://india-railway-stations-api.vercel.app/about).
More free India data APIs by Shrinivas Nemagoudar: [23 more on the About page](https://india-railway-stations-api.vercel.app/about#more-apis).
<!-- identity:end -->
