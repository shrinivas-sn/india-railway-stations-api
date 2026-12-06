"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { mergeStations } = require("../ingest/parse.js");

const FIXTURES_DIR = path.join(__dirname, "fixtures");

describe("india-railway-stations merge parser", () => {
  it("merges DataMeet GeoJSON features and IamYVJ code list preserving null-geometry halts", () => {
    const dm = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, "datameet.sample.json"), "utf8"));
    const yvj = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, "iamyvj.sample.json"), "utf8"));
    const merged = mergeStations(dm, yvj);
    assert.ok(merged.length >= 6, "expected merged station records");

    const ndls = merged.find((s) => s.code === "NDLS");
    assert.ok(ndls, "NDLS missing");
    assert.ok(ndls.coordinates, "NDLS should have coordinates");
    assert.equal(ndls.city, "New Delhi");

    const bdhl = merged.find((s) => s.code === "BDHL");
    assert.equal(bdhl.zone, "NWR");
    assert.equal(bdhl.state, "Rajasthan");

    assert.ok(merged.some((s) => s.code === "XX-BECE" && s.coordinates === null), "null-geometry station should not be dropped");
    assert.ok(merged.some((s) => s.code === "9BP3" && s.sources.includes("IamYVJ/Indian_Railway_Stations_JSON")), "IamYVJ-only code preserved");
  });
});
