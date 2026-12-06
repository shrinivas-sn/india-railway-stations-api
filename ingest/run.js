"use strict";

const https = require("node:https");
const fs = require("node:fs");
const path = require("node:path");
const { mergeStations } = require("./parse.js");
const { enrichStations } = require("./enrich.js");

const DM_URL = "https://raw.githubusercontent.com/datameet/railways/master/stations.json";
const YVJ_URL = "https://raw.githubusercontent.com/IamYVJ/Indian_Railway_Stations_JSON/master/railwayStationsList.json";
const DATA_DIR = path.join(__dirname, "..", "data");
const REFERENCE = {
  wikidata: require("./reference/wikidata-stations.json"),
  boundaries: require("./reference/state-boundaries.json"),
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fetchJson(url, retries = 3, gapMs = 10000) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      const req = https.get(url, { family: 4, timeout: 30000, headers: { "User-Agent": "india-railway-stations-api/0.1" } }, (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const chunks = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () => {
            try {
              resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
            } catch (e) {
              reject(e);
            }
          });
        } else if (n < retries && [429, 500, 502, 503, 504].includes(res.statusCode)) {
          sleep(gapMs).then(() => attempt(n + 1));
        } else {
          reject(new Error(`HTTP ${res.statusCode} fetching ${url}`));
        }
      });
      req.on("timeout", () => req.destroy(new Error(`Timeout fetching ${url}`)));
      req.on("error", (err) => {
        if (n < retries) sleep(gapMs).then(() => attempt(n + 1));
        else reject(err);
      });
    };
    attempt(1);
  });
}

function assertCountWithinDropLimit(prevCount, nextCount, label) {
  if (prevCount > 0 && nextCount < prevCount * 0.9) {
    throw new Error(`${label} count drop > 10% (${prevCount} -> ${nextCount}); refusing write`);
  }
}

function buildDatasets(dmJson, yvjJson, fetchedAt = new Date().toISOString()) {
  const stations = enrichStations(mergeStations(dmJson, yvjJson), REFERENCE);
  const zoneCounts = new Map();
  for (const s of stations) {
    const z = s.zone || "UNASSIGNED";
    zoneCounts.set(z, (zoneCounts.get(z) || 0) + 1);
  }
  const zones = [...zoneCounts.entries()]
    .map(([zone, count]) => ({ zone, count }))
    .sort((a, b) => b.count - a.count || a.zone.localeCompare(b.zone));
  const withCoordinates = stations.filter((s) => s.coordinates !== null).length;
  return {
    stations,
    zones,
    meta: {
      source: "DataMeet Railways (CC0-1.0) + IamYVJ Indian Railway Stations (MIT) + Wikidata (CC0) + Natural Earth (public domain)",
      attribution: "Data: DataMeet Railways (CC0-1.0), IamYVJ Indian Railway Stations (MIT), Wikidata (CC0) and Natural Earth (public domain).",
      source_urls: [
        DM_URL,
        YVJ_URL,
        "https://www.wikidata.org/wiki/Property:P5696",
        "https://www.naturalearthdata.com/downloads/10m-cultural-vectors/",
      ],
      fetched_at: fetchedAt,
      counts: {
        stations: stations.length,
        with_coordinates: withCoordinates,
        with_zone: stations.filter((s) => s.zone !== null).length,
        with_state: stations.filter((s) => s.state !== null).length,
        zones: zones.filter((z) => z.zone !== "UNASSIGNED").length,
      },
    },
  };
}

/** True when every data file already holds this content, so a refresh with no news leaves no commit. */
function isUnchanged(outDir, files) {
  return Object.entries(files).every(([name, text]) => {
    const p = path.join(outDir, name);
    return fs.existsSync(p) && fs.readFileSync(p, "utf8").replaceAll("\r\n", "\n") === text;
  });
}

async function run({ outDir = DATA_DIR } = {}) {
  const [dmJson, yvjJson] = await Promise.all([fetchJson(DM_URL), fetchJson(YVJ_URL)]);
  const next = buildDatasets(dmJson, yvjJson);

  const metaPath = path.join(outDir, "meta.json");
  if (fs.existsSync(metaPath)) {
    const prev = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    assertCountWithinDropLimit(prev.counts?.stations || 0, next.stations.length, "stations");
  }

  fs.mkdirSync(outDir, { recursive: true });
  const files = {
    "stations.json": `${JSON.stringify(next.stations)}\n`,
    "zones.json": `${JSON.stringify(next.zones, null, 2)}\n`,
  };
  if (fs.existsSync(metaPath) && isUnchanged(outDir, files)) {
    next.meta.fetched_at = JSON.parse(fs.readFileSync(metaPath, "utf8")).fetched_at;
  }
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(outDir, name), text);
  fs.writeFileSync(metaPath, `${JSON.stringify(next.meta, null, 2)}\n`);
  console.log(`stations=${next.stations.length} with_coordinates=${next.meta.counts.with_coordinates}`);
  return next;
}

if (require.main === module) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { run, isUnchanged, buildDatasets, assertCountWithinDropLimit };
