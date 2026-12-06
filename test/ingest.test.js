"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildDatasets, assertCountWithinDropLimit } = require("../ingest/run.js");

const FIXTURES_DIR = path.join(__dirname, "fixtures");

describe("india-railway-stations ingest pipeline", () => {
  it("builds stations, zones, and meta from upstream fixture JSONs", () => {
    const dm = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, "datameet.sample.json"), "utf8"));
    const yvj = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, "iamyvj.sample.json"), "utf8"));
    const out = buildDatasets(dm, yvj);
    assert.ok(out.stations.length >= 6);
    assert.ok(out.zones.length >= 3);
    assert.equal(out.meta.counts.stations, out.stations.length);
  });

  it("throws and refuses write on >10% accidental count drop", () => {
    assert.throws(() => assertCountWithinDropLimit(10000, 8900, "stations"), /drop/i);
    assert.doesNotThrow(() => assertCountWithinDropLimit(10000, 9200, "stations"));
  });
});
