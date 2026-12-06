"use strict";

/** Wikidata operator (railway division, or a zone itself) -> zone code. */
const DIVISION_ZONES = {
  Q4902214: "CR", // Bhusawal Railway Division
  Q3345408: "CR", // Central Railway zone
  Q24088900: "CR", // Mumbai CR railway division
  Q6959020: "CR", // Nagpur CR Railway Division
  Q7260116: "CR", // Pune Railway Division
  Q7555803: "CR", // Solapur Railway Division
  Q19891252: "ECR", // Danapur railway division
  Q24088882: "ECR", // Dhanbad railway division
  Q3348026: "ECR", // East Central Railway zone
  Q24088884: "ECR", // Pandit Deen Dayal Upadhyaya railway division
  Q24088886: "ECR", // Samastipur railway division
  Q24088888: "ECR", // Sonpur railway division
  Q24088795: "ECoR", // Khurda Road railway division
  Q24088880: "ECoR", // Sambalpur railway division
  Q24088895: "ER", // Asansol railway division
  Q23073557: "ER", // Howrah railway division
  Q24088897: "ER", // Malda railway division
  Q23073712: "ER", // Sealdah railway division
  Q24088918: "KR", // Karwar railway division
  Q29026289: "KR", // Ratnagiri railway division
  Q4693681: "NCR", // Agra Railway Division
  Q24944089: "NCR", // Jhansi railway division
  Q3595246: "NCR", // North Central Railway zone
  Q24088877: "NCR", // Prayagraj Railway Division
  Q24088815: "NER", // Izzatnagar railway division
  Q24088817: "NER", // Lucknow NER railway division
  Q3595514: "NER", // North Eastern Railway zone
  Q24088813: "NER", // Varanasi railway division
  Q24088831: "NFR", // Alipurduar railway division
  Q24088835: "NFR", // Katihar railway division
  Q24088833: "NFR", // Lumding railway division
  Q3595896: "NFR", // Northeast Frontier Railway zone
  Q23306124: "NFR", // Rangiya railway division
  Q24088837: "NFR", // Tinsukia railway division
  Q24088819: "NR", // Ambala railway division
  Q24088829: "NR", // Delhi railway division
  Q24088821: "NR", // Firozpur railway division
  Q24088825: "NR", // Lucknow NR railway division
  Q24088827: "NR", // Moradabad railway division
  Q3595642: "NR", // Northern Railway zone
  Q24088867: "NWR", // Ajmer railway division
  Q24088871: "NWR", // Bikaner railway division
  Q24088875: "NWR", // Jaipur railway division
  Q24088872: "NWR", // Jodhpur railway division
  Q24912715: "SCR", // Hyderabad railway division
  Q23306066: "SCR", // Nanded railway division
  Q18356553: "SCR", // Secunderabad railway division
  Q3595157: "SCR", // South Central Railway zone
  Q17075713: "SCoR", // Guntakal Railway Division
  Q5619496: "SCoR", // Guntur Railway Division
  Q15917297: "SCoR", // Vijayawada railway division
  Q18394404: "SCoR", // Waltair railway division
  Q24088847: "SECR", // Bilaspur railway division
  Q24088849: "SECR", // Nagpur SEC railway division
  Q23306111: "SECR", // Raipur railway division
  Q24088840: "SER", // Adra railway division
  Q24088842: "SER", // Chakradharpur railway division
  Q24088845: "SER", // Kharagpur railway division
  Q23306117: "SER", // Ranchi railway division
  Q17508802: "SR", // Chennai railway division
  Q18127640: "SR", // Madurai railway division
  Q7126631: "SR", // Palakkad railway division
  Q18353662: "SR", // Salem railway division
  Q3276096: "SR", // Southern Railway
  Q7785513: "SR", // Thiruvananthapuram railway division
  Q15614026: "SR", // Tiruchirappalli Railway Division
  Q24088643: "SWR", // Bengaluru railway division
  Q24088892: "SWR", // Hubballi railway division
  Q24088890: "SWR", // Mysuru railway division
  Q3595518: "SWR", // South Western Railway zone
  Q24088851: "WCR", // Bhopal railway division
  Q24088855: "WCR", // Jabalpur railway division
  Q24088653: "WCR", // Kota Railway division
  Q23305692: "WR", // Ahmedabad railway division
  Q24088864: "WR", // Bhavnagar railway division
  Q24088865: "WR", // Mumbai WR railway division
  Q24088861: "WR", // Rajkot railway division
  Q24088859: "WR", // Ratlam railway division
  Q24088858: "WR", // Vadodara railway division
  Q3595151: "WR", // Western Railway zone
};

// South Coast Railway (SCoR) began on 1 June 2026 with divisions from SCR and ECoR; the upstream list predates it.
// Waltair was split the same day, by section (Cabinet note, PIB 2100854): the rest of it went to ECoR's Rayagada division.
const WALTAIR = "Q18394404";
const WALTAIR_ECOR_IN_AP = new Set(
  // Kottavalasa-Araku line, Parlakhemundi-Gunupur line, and Jimidipeta beyond Kuneru
  "MVW LVK SUP BDVR SLPM TXD CMDP BGHU KVLS SMLG ARK GPJ LRI BSDR PLSG JMPT".split(" ")
);
// Palasa-Ichchapuram moved from ECoR's Khurda Road division to SCoR; Kuneru is the last SCoR station on its line.
const SCOR_STATIONS = new Set("PSA SUDV MMS BAV SPT JPI IPM KNRT".split(" "));

/** Zone for a station from its Wikidata divisions, or null when they do not settle it. */
function zoneFor(code, divisions, state) {
  if (SCOR_STATIONS.has(code)) return "SCoR";
  const zones = divisions.map((d) => {
    if (d !== WALTAIR) return DIVISION_ZONES[d];
    if (state === "Andhra Pradesh" && !WALTAIR_ECOR_IN_AP.has(code)) return "SCoR";
    return state || WALTAIR_ECOR_IN_AP.has(code) ? "ECoR" : null;
  });
  return new Set(zones).size === 1 ? zones[0] : null;
}

const MIN_KM_FROM_OTHER_STATE = 5;
const MAX_KM_OUTSIDE = 3; // coastal stations can fall just outside a simplified coastline

function inRing(ring, x, y) {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    const [xa, ya] = ring[a];
    const [xb, yb] = ring[b];
    if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) inside = !inside;
  }
  return inside;
}

/** Kilometres from a point to a state: 0 when inside it. */
function distanceKm(polygons, x, y) {
  if (polygons.some((p) => inRing(p[0], x, y) && !p.slice(1).some((hole) => inRing(hole, x, y)))) return 0;
  const k = Math.cos((y * Math.PI) / 180);
  let best = Infinity;
  for (const p of polygons) {
    for (const ring of p) {
      for (let i = 1; i < ring.length; i++) {
        const x1 = (ring[i - 1][0] - x) * k;
        const y1 = ring[i - 1][1] - y;
        const dx = (ring[i][0] - x) * k - x1;
        const dy = ring[i][1] - y - y1;
        const t = Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / (dx * dx + dy * dy || 1)));
        best = Math.min(best, Math.hypot(x1 + t * dx, y1 + t * dy) * 111.2);
      }
    }
  }
  return best;
}

/** The state a point is in, or null when another state is close enough to make that doubtful. */
function stateAt(boundaries, lon, lat) {
  const near = boundaries
    .map((b) => {
      b.box ??= b.polygons.flat(2).reduce(
        (m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)],
        [180, 90, -180, -90]
      );
      const [w, s, e, n] = b.box;
      if (lon < w - 0.1 || lon > e + 0.1 || lat < s - 0.1 || lat > n + 0.1) return null;
      return { state: b.state, km: distanceKm(b.polygons, lon, lat) };
    })
    .filter(Boolean)
    .sort((a, b) => a.km - b.km);
  if (!near.length || near[0].km > MAX_KM_OUTSIDE) return null;
  return near.length > 1 && near[1].km < MIN_KM_FROM_OTHER_STATE ? null : near[0].state;
}

/** Fills missing zones and states, and says where each value came from. Upstream values win unless out of date. */
function enrichStations(stations, { wikidata, boundaries }) {
  for (const s of stations) {
    const extra = wikidata[s.code] || { divisions: [], points: [] };
    const point = s.coordinates ? [s.coordinates.lon, s.coordinates.lat] : extra.points.length === 1 ? extra.points[0] : null;
    s.state_source = s.state ? "datameet" : null;
    if (point && (!s.state || s.state === "Andhra Pradesh")) {
      const found = stateAt(boundaries, point[0], point[1]);
      // Upstream still lists some Telangana stations under Andhra Pradesh, as before the 2014 split.
      if (found && (!s.state || found === "Telangana")) {
        s.state = found;
        s.state_source = "natural-earth";
      }
    }

    s.zone_source = s.zone ? "datameet" : null;
    const zone = zoneFor(s.code, extra.divisions, s.state);
    if (zone && (!s.zone || (zone === "SCoR" && ["SCR", "ECoR"].includes(s.zone)))) {
      s.zone = zone;
      s.zone_source = "wikidata";
    }
  }
  return stations;
}

module.exports = { DIVISION_ZONES, WALTAIR, zoneFor, stateAt, enrichStations };
