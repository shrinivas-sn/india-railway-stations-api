"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { isUnchanged, buildDatasets, assertCountWithinDropLimit } = require("../ingest/run.js");
const { zoneFor, stateAt, enrichStations } = require("../ingest/enrich.js");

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

  it("fills zones and states only where the evidence is clear, and names the source", () => {
    assert.equal(zoneFor("BZA", ["Q15917297"], "Andhra Pradesh"), "SCoR");
    assert.equal(zoneFor("VSKP", ["Q18394404"], "Andhra Pradesh"), "SCoR");
    assert.equal(zoneFor("ARK", ["Q18394404"], "Andhra Pradesh"), "ECoR");
    assert.equal(zoneFor("KRPU", ["Q18394404"], "Odisha"), "ECoR");
    assert.equal(zoneFor("PSA", ["Q24088795"], null), "SCoR");
    assert.equal(zoneFor("X", ["Q24088829", "Q24088859"], null), null, "two zones settle nothing");

    const square = (state, w, e) => ({ state, polygons: [[[[w, 10], [e, 10], [e, 12], [w, 12], [w, 10]]]] });
    const boundaries = [square("Telangana", 76, 78), square("Andhra Pradesh", 78, 80)];
    assert.equal(stateAt(boundaries, 77, 11), "Telangana");
    assert.equal(stateAt(boundaries, 77.99, 11), null, "too near another state");
    assert.equal(stateAt(boundaries, 85, 11), null, "outside every state");

    const at = (lon, state, zone) => ({ code: "T", state, zone, coordinates: { lon, lat: 11 } });
    const [a, b, c] = enrichStations([at(77, null, "SR"), at(77, "Andhra Pradesh", null), at(79, "Kerala", null)], { wikidata: {}, boundaries });
    assert.deepEqual([a.state, a.state_source, a.zone_source], ["Telangana", "natural-earth", "datameet"]);
    assert.deepEqual([b.state, b.state_source, b.zone_source], ["Telangana", "natural-earth", null]);
    assert.deepEqual([c.state, c.state_source], ["Kerala", "datameet"]);
  });

  it("throws and refuses write on >10% accidental count drop", () => {
    assert.throws(() => assertCountWithinDropLimit(10000, 8900, "stations"), /drop/i);
    assert.doesNotThrow(() => assertCountWithinDropLimit(10000, 9200, "stations"));
  });

  it("recognises a refresh that changed nothing", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "same-"));
    try {
      fs.writeFileSync(path.join(dir, "a.json"), "[1]\n");
      assert.equal(isUnchanged(dir, { "a.json": "[1]\n" }), true);
      assert.equal(isUnchanged(dir, { "a.json": "[2]\n" }), false);
      assert.equal(isUnchanged(dir, { "a.json": "[1]\n", "b.json": "[]\n" }), false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
