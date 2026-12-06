"use strict";

/**
 * Rebuilds ingest/reference/*.json. Run by hand when divisions or boundaries change, not in the
 * monthly refresh, because Wikidata's query service is often unavailable.
 *
 *   node ingest/build-reference.js <ne_10m_admin_1_states_provinces.geojson> [wikidata-bindings.json]
 */
const fs = require("node:fs");
const path = require("node:path");
const { DIVISION_ZONES } = require("./enrich.js");

const OUT = path.join(__dirname, "reference");
const QUERY =
  "SELECT ?code ?coord ?op WHERE { ?s wdt:P5696 ?code. OPTIONAL{?s wdt:P625 ?coord} OPTIONAL{?s wdt:P137 ?op} }";

async function fetchStations() {
  const res = await fetch(`https://query.wikidata.org/sparql?${new URLSearchParams({ format: "json", query: QUERY })}`, {
    headers: { "User-Agent": "india-railway-stations-api/0.1", Accept: "application/sparql-results+json" },
    signal: AbortSignal.timeout(90000),
  });
  if (!res.ok) throw new Error(`Wikidata HTTP ${res.status}`);
  return (await res.json()).results.bindings.map((b) =>
    Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value]))
  );
}

function buildStations(rows) {
  const out = {};
  for (const r of rows) {
    const code = String(r.code || "").trim().toUpperCase();
    if (!code) continue;
    out[code] ??= { divisions: [], points: [] };
    const op = r.op ? r.op.split("/").pop() : null;
    if (op && DIVISION_ZONES[op] && !out[code].divisions.includes(op)) out[code].divisions.push(op);
    const m = /^Point\(([-\d.]+) ([-\d.]+)\)$/i.exec(r.coord || "");
    if (m) {
      const pt = [Number(Number(m[1]).toFixed(5)), Number(Number(m[2]).toFixed(5))];
      if (!out[code].points.some((p) => p[0] === pt[0] && p[1] === pt[1])) out[code].points.push(pt);
    }
  }
  return Object.fromEntries(
    Object.entries(out)
      .filter(([, v]) => v.divisions.length || v.points.length)
      .map(([k, v]) => [k, { divisions: v.divisions.sort(), points: v.points.sort((a, b) => a[0] - b[0] || a[1] - b[1]) }])
      .sort(([a], [b]) => (a < b ? -1 : 1))
  );
}

function buildStates(geojson) {
  const round = (r) => r.map(([x, y]) => [Number(x.toFixed(4)), Number(y.toFixed(4))]);
  return geojson.features
    .filter((f) => f.properties.adm0_a3 === "IND")
    .map((f) => ({
      state: f.properties.name,
      polygons: (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p.map(round)),
    }))
    .sort((a, b) => (a.state < b.state ? -1 : 1));
}

async function main([boundaryFile, stationFile]) {
  if (!boundaryFile) throw new Error("Pass the Natural Earth admin-1 GeoJSON path.");
  const rows = stationFile ? JSON.parse(fs.readFileSync(stationFile, "utf8")).st : await fetchStations();
  const stations = buildStations(rows);
  if (Object.keys(stations).length < 5000) throw new Error("Wikidata returned too few stations; refusing write");
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "wikidata-stations.json"), `${JSON.stringify(stations)}\n`);
  fs.writeFileSync(path.join(OUT, "state-boundaries.json"), `${JSON.stringify(buildStates(JSON.parse(fs.readFileSync(boundaryFile, "utf8"))))}\n`);
  console.log(`stations=${Object.keys(stations).length}`);
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
