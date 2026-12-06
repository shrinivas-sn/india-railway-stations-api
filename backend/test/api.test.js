'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../src/app');
const { ATTRIBUTION } = require('../src/stations-service');

const readData = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', name), 'utf8'));

function listen(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function getJson(baseUrl, path) {
  const res = await fetch(`${baseUrl}${path}`);
  return { status: res.status, headers: res.headers, body: await res.json() };
}

test('known-truth railway stations: NDLS, CSTM, CSMT, SBC, and HWH', async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  const { server, url } = await listen(app);
  try {
    const ndls = await getJson(url, '/v1/stations/ndls');
    assert.equal(ndls.status, 200);
    assert.equal(ndls.body.success, true);
    assert.equal(ndls.body.data.name, 'NEW DELHI');
    assert.equal(ndls.body.meta.attribution, ATTRIBUTION);

    const cstm = await getJson(url, '/v1/stations/CSTM');
    assert.equal(cstm.status, 200);
    assert.equal(cstm.body.data.zone, 'CR');
    assert.equal(cstm.body.data.state, 'Maharashtra');

    const csmt = await getJson(url, '/v1/stations/CSMT');
    assert.equal(csmt.status, 200);
    assert.equal(csmt.body.data.code, 'CSMT');

    const sbc = await getJson(url, '/v1/stations/SBC');
    assert.equal(sbc.status, 200);
    assert.equal(sbc.body.data.zone, 'SWR');

    const hwh = await getJson(url, '/v1/stations/HWH');
    assert.equal(hwh.status, 200);
    assert.equal(hwh.body.data.name, 'HOWRAH JN');
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('filtering, nearby Haversine search, zones, meta, and CORS *', async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  const { server, url } = await listen(app);
  try {
    const health = await getJson(url, '/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('access-control-allow-origin'), '*');
    assert.equal(health.body.meta.latest_fetched_at, readData('meta.json').fetched_at);
    assert.equal(health.body.data.counts.stations, readData('stations.json').length);

    const list = await getJson(url, '/v1/stations?zone=SWR&has_coordinates=true');
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 20);
    assert.ok(list.body.data.every((x) => x.zone === 'SWR' && x.coordinates));

    const nearby = await getJson(url, '/v1/stations/nearby?lat=28.6423&lon=77.2200&km=5&limit=5');
    assert.equal(nearby.status, 200);
    assert.ok(nearby.body.data.length >= 1);
    assert.equal(nearby.body.data[0].code, 'NDLS');
    assert.ok(nearby.body.data[0].distance_km < 0.2);

    const zones = await getJson(url, '/v1/zones');
    assert.equal(zones.status, 200);
    assert.equal(zones.body.data.length, readData('zones.json').length);

    const unassigned = await getJson(url, '/v1/stations?zone=UNASSIGNED&limit=5');
    assert.equal(unassigned.status, 200);
    assert.equal(unassigned.body.data.length, 5);
    assert.ok(unassigned.body.data.every((x) => !x.zone));

    assert.ok(zones.body.data.every((z) => z.zone !== '?'), 'unknown zone marker must not be served as a zone');

    const meta = await getJson(url, '/v1/meta');
    assert.equal(meta.status, 200);
    assert.equal(meta.body.data.counts.with_coordinates, readData('stations.json').filter((s) => s.coordinates).length);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('validation returns 400 on bad km/coords/limit/hostile params, 404 on unknown code, and 429 on rate limit', async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  const { server, url } = await listen(app);
  try {
    for (const bad of [
      '/v1/stations?limit=101',
      '/v1/stations?limit=0',
      '/v1/stations?has_coordinates=maybe',
      '/v1/stations?zone[code]=SWR',
      '/v1/stations?q=a&q=b',
      '/v1/stations/nearby?lat=28.6',
      '/v1/stations/nearby?lat=28.6&lon=77.2&km=51',
      '/v1/stations/nearby?lat=28.6&lon=77.2&km=0',
      '/v1/stations/nearby?lat=999&lon=77.2',
      '/v1/stations/%',
    ]) {
      const res = await getJson(url, bad);
      assert.equal(res.status, 400, bad);
      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'INVALID_PARAM');
    }

    for (const [path404, code] of [
      ['/v1/stations?zone=ZZZ', 'UNKNOWN_ZONE'],
      ['/v1/stations?state=Atlantis', 'UNKNOWN_STATE'],
    ]) {
      const res = await getJson(url, path404);
      assert.equal(res.status, 404, path404);
      assert.equal(res.body.error.code, code);
      assert.match(res.body.error.message, /Valid values: /);
    }

    const notFound = await getJson(url, '/v1/stations/ZZZZZZ');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.error.code, 'NOT_FOUND');
  } finally {
    await new Promise((r) => server.close(r));
  }

  const rlApp = createApp({ rateLimitMax: 1, quiet: true }).app;
  const rl = await listen(rlApp);
  try {
    const first = await getJson(rl.url, '/v1/zones');
    assert.equal(first.status, 200);
    const second = await getJson(rl.url, '/v1/zones');
    assert.equal(second.status, 429);
    assert.equal(second.body.error.code, 'RATE_LIMITED');
  } finally {
    await new Promise((r) => rl.server.close(r));
  }
});
