# Data Notes — India Railway Station Directory API

Captured: 2026-12-06 from live upstream datasets:
- `datameet/railways` (`stations.json`, CC0-1.0): `8,990` GeoJSON features (`293` have `geometry: null`, e.g. non-revenue block/cabin entries like `XX-BECE`). Even major stations such as `NDLS` (`NEW DELHI`) have `state: null, zone: null` in DataMeet.
- `IamYVJ/Indian_Railway_Stations_JSON` (`railwayStationsList.json`, MIT): `10,733` code/name/city entries (e.g. `9BP3`, `ACAB`, `ABB`, `NDLS` -> `"New Delhi"`).

Merged result (`ingest/parse.js`): **`10,758` unique station codes**, **`8,697` with coordinates**, **`4,458` with railway zone**, **`4.06 MB`** committed JSON.
