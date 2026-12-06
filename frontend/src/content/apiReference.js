export const API_ENDPOINTS = [
  {
    method: 'GET',
    path: '/v1/stations',
    summary: 'Search and filter 10,758 Indian railway stations.',
    query: 'q, zone, state, has_coordinates (true|false), limit (default 20, max 100), offset',
    example: '/v1/stations?zone=SWR&has_coordinates=true&limit=10',
  },
  {
    method: 'GET',
    path: '/v1/stations/nearby',
    summary: 'Rank geocoded stations within km (default 10, max 50) of lat/lon.',
    query: 'lat (required), lon (required), km (default 10, max 50), limit (default 20, max 100)',
    example: '/v1/stations/nearby?lat=28.6423&lon=77.2200&km=5&limit=5',
  },
  {
    method: 'GET',
    path: '/v1/stations/:code',
    summary: 'Fetch a single railway station by code (case-insensitive).',
    query: 'Path param: code (e.g. NDLS, CSTM, SBC, HWH)',
    example: '/v1/stations/NDLS',
  },
  {
    method: 'GET',
    path: '/v1/zones',
    summary: 'List all railway zone buckets with station counts.',
    query: 'None',
    example: '/v1/zones',
  },
  {
    method: 'GET',
    path: '/v1/meta',
    summary: 'Return upstream dataset counts, sources, and state coverage.',
    query: 'None',
    example: '/v1/meta',
  },
  {
    method: 'GET',
    path: '/health',
    summary: 'Operational health check with live counts and rate limit metadata.',
    query: 'None',
    example: '/health',
  },
];
