import { COUNTS } from '../generated/counts.js';
import { GUIDES } from './guidesData.js';

export const PAGE_META = {
  home: {
    title: 'India Railway Stations API | Station Codes & Lookup',
    description:
      `Keyless REST API serving ${COUNTS.stations} Indian railway station codes, zones, states, and ${COUNTS.with_coordinates} geocoded coordinates.`,
  },
  docs: {
    title: 'API Docs | India Railway Stations API',
    description:
      'Endpoint reference, Haversine nearby search rules, query parameters, OpenAPI spec, and curl examples.',
  },
  playground: {
    title: 'API Playground | India Railway Stations API',
    description:
      'Interactive explorer for querying Indian railway station codes, zone filters, and nearby coordinates live.',
  },
  guides: {
    title: 'Guides | India Railway Stations API',
    description:
      'Developer guides for resolving station codes, filtering railway zones, and searching nearby junctions.',
  },
  status: {
    title: 'Dataset Status | India Railway Stations API',
    description:
      'Inspect merged station coverage, geocoded coordinates count, zone breakdown, and live /health status.',
  },
  about: {
    title: 'About | India Railway Stations API',
    description:
      'Where station, zone and state data comes from: DataMeet, IamYVJ, Wikidata and Natural Earth, and how it is merged.',
  },
  notFound: {
    title: 'Page Not Found | India Railway Stations API',
    description:
      'The requested route was not found on the India Railway Stations API portal. Browse the directory or docs.',
  },
};

export function metaForPath(pathname) {
  if (pathname === '/') return PAGE_META.home;
  if (pathname === '/docs') return PAGE_META.docs;
  if (pathname === '/playground') return PAGE_META.playground;
  if (pathname === '/guides') return PAGE_META.guides;
  if (pathname === '/status') return PAGE_META.status;
  if (pathname === '/about') return PAGE_META.about;
  if (pathname.startsWith('/guides/')) {
    const slug = pathname.slice('/guides/'.length);
    const guide = GUIDES.find((g) => g.id === slug);
    if (guide) {
      return {
        title: `${guide.shortTitle} | India Railway Stations`,
        description: guide.summary,
        guide,
      };
    }
  }
  return PAGE_META.notFound;
}
