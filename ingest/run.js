"use strict";

const https = require("node:https");
const fs = require("node:fs");
const path = require("node:path");
const { mergeStations } = require("./parse.js");

const DM_URL = "https://raw.githubusercontent.com/datameet/railways/master/stations.json";
const YVJ_URL = "https://raw.githubusercontent.com/IamYVJ/Indian_Railway_Stations_JSON/master/railwayStationsList.json";
const DATA_DIR = path.join(__dirname, "..", "data");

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
  const stations = mergeStations(dmJson, yvjJson);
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
      source: "DataMeet Railways (CC0-1.0) + IamYVJ Indian Railway Stations (MIT)",
      attribution: "Data: DataMeet Railways (CC0-1.0) and IamYVJ Indian Railway Stations (MIT).",
      source_urls: [DM_URL, YVJ_URL],
      fetched_at: fetchedAt,
      counts: {
        stations: stations.length,
        with_coordinates: withCoordinates,
        with_zone: stations.filter((s) => s.zone !== null).length,
        zones: zones.length,
      },
    },
  };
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
  fs.writeFileSync(path.join(outDir, "stations.json"), `${JSON.stringify(next.stations)}\n`);
  fs.writeFileSync(path.join(outDir, "zones.json"), `${JSON.stringify(next.zones, null, 2)}\n`);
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

module.exports = { run, buildDatasets, assertCountWithinDropLimit };
