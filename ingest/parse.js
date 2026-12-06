"use strict";

function normaliseCode(code) {
  return String(code || "").trim().toUpperCase();
}

function normaliseText(v) {
  const s = v !== undefined && v !== null ? String(v).trim() : "";
  return s === "" || s === "?" ? null : s;
}

function normaliseState(v) {
  const s = normaliseText(v);
  return { Orissa: "Odisha", "Delhi NCT": "Delhi" }[s] || s;
}

function mergeStations(dataMeetGeoJson, iamYvjObj) {
  const byCode = new Map();
  const features = Array.isArray(dataMeetGeoJson && dataMeetGeoJson.features) ? dataMeetGeoJson.features : [];

  for (const feat of features) {
    const props = feat && feat.properties ? feat.properties : {};
    const code = normaliseCode(props.code);
    if (!code) continue;
    const coords =
      feat.geometry && feat.geometry.type === "Point" && Array.isArray(feat.geometry.coordinates) && feat.geometry.coordinates.length >= 2
        ? { lon: Number(feat.geometry.coordinates[0]), lat: Number(feat.geometry.coordinates[1]) }
        : null;
    byCode.set(code, {
      code,
      name: normaliseText(props.name),
      zone: normaliseText(props.zone),
      state: normaliseState(props.state),
      address: normaliseText(props.address),
      city: null,
      coordinates: coords,
      sources: ["datameet/railways"],
      source_url: "https://github.com/datameet/railways/blob/master/stations.json",
      attribution: "Data: DataMeet Railways (CC0-1.0), IamYVJ Indian Railway Stations (MIT), Wikidata (CC0) and Natural Earth (public domain).",
    });
  }

  const list = Array.isArray(iamYvjObj && iamYvjObj.stations) ? iamYvjObj.stations : [];
  for (const row of list) {
    const code = normaliseCode(row && row.stnCode);
    if (!code) continue;
    const name = normaliseText(row.stnName);
    const city = normaliseText(row.stnCity);
    if (byCode.has(code)) {
      const existing = byCode.get(code);
      if (!existing.name && name) existing.name = name;
      if (!existing.city && city) existing.city = city;
      if (!existing.sources.includes("IamYVJ/Indian_Railway_Stations_JSON")) {
        existing.sources.push("IamYVJ/Indian_Railway_Stations_JSON");
      }
    } else {
      byCode.set(code, {
        code,
        name,
        zone: null,
        state: null,
        address: city,
        city,
        coordinates: null,
        sources: ["IamYVJ/Indian_Railway_Stations_JSON"],
        source_url: "https://github.com/IamYVJ/Indian_Railway_Stations_JSON/blob/master/railwayStationsList.json",
        attribution: "Data: DataMeet Railways (CC0-1.0), IamYVJ Indian Railway Stations (MIT), Wikidata (CC0) and Natural Earth (public domain).",
      });
    }
  }

  return [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code));
}

module.exports = { mergeStations };
