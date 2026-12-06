'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ATTRIBUTION = 'Data: DataMeet Railways (CC0-1.0), IamYVJ Indian Railway Stations (MIT), Wikidata (CC0) and Natural Earth (public domain).';
const SOURCE_NAME = 'DataMeet Railways + IamYVJ Indian Railway Stations';
const SOURCE_URL = 'https://github.com/datameet/railways';
const DEFAULT_DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const MAX_QUERY_LEN = 120;
const EARTH_RADIUS_KM = 6371;

class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function readJson(dir, name) {
  return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
}

function rejectBracketedKeys(query) {
  for (const key of Object.keys(query || {})) {
    if (key.includes('[') || key.includes(']')) {
      throw new ApiError(400, 'INVALID_PARAM', 'Nested or array query parameters are not supported.');
    }
  }
}

function cleanStringParam(raw, name) {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'string') {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be a string.`);
  }
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > MAX_QUERY_LEN) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' exceeds ${MAX_QUERY_LEN} characters.`);
  }
  return trimmed;
}

function parseIntRange(raw, name, defaultVal, minVal, maxVal) {
  if (raw === undefined || raw === '') return defaultVal;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw.trim())) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be an integer between ${minVal} and ${maxVal}.`);
  }
  const n = Number(raw.trim());
  if (!Number.isInteger(n) || n < minVal || n > maxVal) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be an integer between ${minVal} and ${maxVal}.`);
  }
  return n;
}

function parseBooleanParam(raw, name) {
  if (raw === undefined || raw === '') return undefined;
  if (typeof raw !== 'string') {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be 'true' or 'false'.`);
  }
  const v = raw.trim().toLowerCase();
  if (v === 'true') return true;
  if (v === 'false') return false;
  throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be 'true' or 'false'.`);
}

function parseCoord(raw, name, minVal, maxVal) {
  if (raw === undefined || raw === null || typeof raw !== 'string' || !raw.trim()) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' query parameter is required.`);
  }
  const num = Number(raw.trim());
  if (!Number.isFinite(num) || num < minVal || num > maxVal) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be a number between ${minVal} and ${maxVal}.`);
  }
  return num;
}

function parseKm(raw, defaultVal = 10, maxVal = 50) {
  if (raw === undefined || raw === '') return defaultVal;
  if (typeof raw !== 'string') {
    throw new ApiError(400, 'INVALID_PARAM', `'km' must be a number between 0 and ${maxVal}.`);
  }
  const num = Number(raw.trim());
  if (!Number.isFinite(num) || num <= 0 || num > maxVal) {
    throw new ApiError(400, 'INVALID_PARAM', `'km' must be > 0 and <= ${maxVal}.`);
  }
  return num;
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** CONVENTIONS: an unknown enum-like value is a 404 that lists the valid values. */
function unknownValue(name, value, valid) {
  return new ApiError(404, `UNKNOWN_${name.toUpperCase()}`, `Unknown ${name} '${String(value).slice(0, 64)}'. Valid values: ${valid.join(', ')}.`, {
    valid_values: valid,
  });
}

function createStationsService({ dataDir = DEFAULT_DATA_DIR } = {}) {
  const stations = readJson(dataDir, 'stations.json');
  const zones = readJson(dataDir, 'zones.json');
  const meta = readJson(dataDir, 'meta.json');

  const indexed = stations.map((s) => ({
    raw: s,
    codeLow: String(s.code || '').toLowerCase(),
    zoneLow: String(s.zone || '').toLowerCase(),
    stateLow: String(s.state || '').toLowerCase(),
    hasCoords: Boolean(s.coordinates && Number.isFinite(s.coordinates.lat) && Number.isFinite(s.coordinates.lon)),
    searchHay: `${s.code || ''} ${s.name || ''} ${s.city || ''} ${s.state || ''} ${s.zone || ''}`.toLowerCase(),
  }));

  const byCode = new Map(indexed.map((entry) => [entry.codeLow, entry.raw]));
  const withCoords = indexed.filter((entry) => entry.hasCoords);
  const states = [...new Set(stations.map((s) => s.state).filter(Boolean))].sort();

  function getStations(query = {}) {
    rejectBracketedKeys(query);
    const q = cleanStringParam(query.q, 'q');
    const zone = cleanStringParam(query.zone, 'zone');
    const state = cleanStringParam(query.state, 'state');
    const hasCoordinates = parseBooleanParam(query.has_coordinates, 'has_coordinates');
    const limit = parseIntRange(query.limit, 'limit', 20, 1, 100);
    const offset = parseIntRange(query.offset, 'offset', 0, 0, 20000);

    const qLow = q ? q.toLowerCase() : null;
    const zLow = zone ? zone.toLowerCase() : null;
    const sLow = state ? state.toLowerCase() : null;
    const zoneNames = zones.map((z) => z.zone);
    if (zLow && !zoneNames.some((z) => z.toLowerCase() === zLow)) throw unknownValue('zone', zone, zoneNames);
    if (sLow && !states.some((s) => s.toLowerCase().includes(sLow))) throw unknownValue('state', state, states);

    const matched = [];
    for (const entry of indexed) {
      if (qLow && !entry.searchHay.includes(qLow)) continue;
      if (zLow) {
        if (zLow === 'unassigned') {
          if (entry.zoneLow) continue;
        } else if (entry.zoneLow !== zLow) {
          continue;
        }
      }
      if (sLow && !entry.stateLow.includes(sLow)) continue;
      if (hasCoordinates !== undefined && entry.hasCoords !== hasCoordinates) continue;
      matched.push(entry.raw);
    }

    return {
      items: matched.slice(offset, offset + limit),
      totalMatched: matched.length,
      filters: {
        q: q ?? null,
        zone: zone ?? null,
        state: state ?? null,
        has_coordinates: hasCoordinates ?? null,
        limit,
        offset,
      },
    };
  }

  function getNearbyStations(query = {}) {
    rejectBracketedKeys(query);
    const lat = parseCoord(query.lat, 'lat', -90, 90);
    const lon = parseCoord(query.lon, 'lon', -180, 180);
    const km = parseKm(query.km, 10, 50);
    const limit = parseIntRange(query.limit, 'limit', 20, 1, 100);

    const results = [];
    for (const entry of withCoords) {
      const { lat: sLat, lon: sLon } = entry.raw.coordinates;
      const dist = haversineKm(lat, lon, sLat, sLon);
      if (dist <= km) {
        results.push({ raw: entry.raw, dist });
      }
    }

    results.sort((a, b) => a.dist - b.dist);

    return {
      items: results.slice(0, limit).map(({ raw, dist }) => ({
        ...raw,
        distance_km: Number(dist.toFixed(2)),
      })),
      totalMatched: results.length,
      filters: { lat, lon, km, limit },
    };
  }

  function getStationByCode(code) {
    const key = String(code || '').trim().toLowerCase();
    const hit = byCode.get(key);
    if (!hit) {
      throw new ApiError(404, 'NOT_FOUND', `Railway station '${String(code).slice(0, 32)}' not found.`);
    }
    return hit;
  }

  function getZones() {
    return zones;
  }

  function getMeta() {
    return {
      ...meta,
      states_count: states.length,
    };
  }

  return {
    getStations,
    getNearbyStations,
    getStationByCode,
    getZones,
    getMeta,
    states,
    attribution: ATTRIBUTION,
    sourceName: SOURCE_NAME,
    sourceUrl: SOURCE_URL,
  };
}

module.exports = {
  ApiError,
  ATTRIBUTION,
  SOURCE_NAME,
  SOURCE_URL,
  createStationsService,
};
