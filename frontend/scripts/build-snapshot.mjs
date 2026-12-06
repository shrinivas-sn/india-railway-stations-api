import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATA_DIR = join(ROOT, 'data');
const OUT_FILE = join(ROOT, 'frontend', 'src', 'generated', 'snapshot.json');

function loadJson(name) {
  return JSON.parse(readFileSync(join(DATA_DIR, name), 'utf8'));
}

const meta = loadJson('meta.json');
const stations = loadJson('stations.json');
const zones = loadJson('zones.json');

const byCode = new Map(stations.map((s) => [s.code, s]));
const featuredCodes = ['NDLS', 'CSTM', 'CSMT', 'SBC', 'HWH', 'MAS', 'SC', 'PUNE', 'ADI', 'JP', 'BPL', 'LKO'];
const featured = featuredCodes.map((c) => byCode.get(c)).filter(Boolean);
const featuredSet = new Set(featured.map((s) => s.code));

for (const st of stations) {
  if (featured.length >= 12) break;
  if (!featuredSet.has(st.code) && st.zone && st.coordinates) {
    featured.push(st);
    featuredSet.add(st.code);
  }
}

const states = [...new Set(stations.map((s) => s.state).filter(Boolean))].sort();

const snapshot = {
  meta,
  zones,
  states,
  stations: featured,
};

mkdirSync(dirname(OUT_FILE), { recursive: true });
writeFileSync(OUT_FILE, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
console.log(`Wrote ${OUT_FILE} (${featured.length} featured stations, ${states.length} states).`);
