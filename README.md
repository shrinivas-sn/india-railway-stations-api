# India Railway Station Directory API

Keyless JSON REST API serving 10,758 Indian railway station codes, zones, states, and coordinates merged from DataMeet Railways (CC0-1.0) and IamYVJ Indian Railway Stations (MIT).

## Endpoints

- `GET /health` — operational readiness, station counts, and endpoint list (`no-store`)
- `GET /v1/stations` — filter stations (`q`, `zone`, `state`, `has_coordinates`, `limit` default `20` max `100`, `offset`)
- `GET /v1/stations/nearby` — Haversine proximity search (`lat`, `lon`, `km` default `10` max `50`, `limit`) over 8,697 geocoded stations
- `GET /v1/stations/:code` — single station lookup by code (for example `NDLS`, `CSTM`, `CSMT`, `SBC`, `HWH`)
- `GET /v1/zones` — railway zone summary counts (`19` buckets including unassigned halts)
- `GET /v1/meta` — upstream sources, attribution, counts, and covered state count

## Attribution

Data: DataMeet Railways (CC0-1.0) and IamYVJ Indian Railway Stations (MIT).

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](/about).
<!-- identity:end -->
