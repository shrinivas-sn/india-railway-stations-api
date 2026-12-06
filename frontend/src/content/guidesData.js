import { COUNTS } from '../generated/counts.js';
export const GUIDES = [
  {
    id: 'resolving-station-codes-and-zones',
    shortTitle: 'Station Codes & Zones Guide',
    title: 'Resolving Station Codes, Zones, and Null-Geometry Halts',
    date: '2026-12-06',
    readTime: '4 min read',
    summary:
      `Query GET /v1/stations/:code or filter GET /v1/stations by zone, state, and has_coordinates across ${COUNTS.stations} records.`,
    sections: [
      {
        heading: 'Direct code lookup and partial search',
        paragraphs: [
          'Call GET /v1/stations/:code with any station code (case-insensitive) such as NDLS, CSTM, CSMT, SBC, or HWH. Unknown codes return HTTP 404 with code NOT_FOUND.',
          'Every record carries code, name, zone, zone_source, state, state_source, address, city, coordinates, sources, source_url, and attribution. A zone or state the upstream lists lack is filled from Wikidata or Natural Earth, and the matching _source field says so. Where the evidence is unclear, such as a station within 5 km of a state border, the field stays null.',
        ],
        code: 'curl -s "https://india-railway-stations-api.vercel.app/v1/stations/CSTM"',
        responseSnippet: {
          success: true,
          data: {
            code: 'CSTM',
            name: 'MUMBAI CST',
            zone: 'CR',
            state: 'Maharashtra',
            city: 'Mumbai',
            coordinates: { lon: 72.836903, lat: 18.944481 },
          },
        },
      },
      {
        heading: 'Filter geocoded stations by zone or state',
        paragraphs: [
          'Combine zone, state, and has_coordinates=true on GET /v1/stations to restrict output to mappable junctions across Indian Railways zones.',
        ],
        code: 'curl -s "https://india-railway-stations-api.vercel.app/v1/stations?zone=SWR&has_coordinates=true&limit=10"',
      },
    ],
  },
  {
    id: 'nearby-railway-stations-haversine-lookup',
    shortTitle: 'Nearby Stations Guide',
    title: 'Finding Nearest Railway Stations Within 50 km via Haversine',
    date: '2026-12-06',
    readTime: '3 min read',
    summary:
      `Use GET /v1/stations/nearby with lat, lon, and km (up to 50 km) to rank the closest of ${COUNTS.with_coordinates} geocoded Indian stations.`,
    sections: [
      {
        heading: 'Radius parameters and bounds',
        paragraphs: [
          'Provide finite latitude lat (-90..90), longitude lon (-180..180), and radius km (default 10, max 50). Values above 50 or <= 0 return HTTP 400 INVALID_PARAM.',
          'Results are sorted by ascending distance_km rounded to 2 decimal places.',
        ],
        code: 'curl -s "https://india-railway-stations-api.vercel.app/v1/stations/nearby?lat=28.6423&lon=77.2200&km=5&limit=5"',
      },
    ],
  },
];
