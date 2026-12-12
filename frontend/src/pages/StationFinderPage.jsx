import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import stationData from '../generated/station-code-finder.json';
import { useSiteOrigin } from '../lib/site';

export default function StationFinderPage() {
  const origin = useSiteOrigin();
  const [queryText, setQueryText] = useState('');
  const [selectedZone, setSelectedZone] = useState('ALL');
  const [stations, setStations] = useState(stationData.sample_stations);
  const [totalMatched, setTotalMatched] = useState(stationData.sample_stations.length);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function searchStations(qVal, zoneVal) {
    const q = String(qVal ?? '').trim();
    const z = zoneVal && zoneVal !== 'ALL' ? zoneVal : '';
    if (!q && !z) {
      setStations(stationData.sample_stations);
      setTotalMatched(stationData.sample_stations.length);
      setError('');
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ limit: '50' });
    if (q) params.set('q', q);
    if (z) params.set('zone', z);
    try {
      const res = await fetch(`/v1/stations?${params.toString()}`, { signal: ctrl.signal });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setStations([]);
        setError(json?.error?.message || `HTTP ${res.status}`);
        return;
      }
      setStations(Array.isArray(json.data) ? json.data : []);
      setTotalMatched(json.meta?.total_matched ?? (json.data || []).length);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message || 'Failed to search stations.');
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h1>Railway station code finder</h1>
        <p className="hero-lead">
          Search {stationData.meta.counts.stations.toLocaleString('en-IN')} Indian Railways station codes by station name
          or code, with zone, state, and map coordinates ({stationData.meta.attribution}). Not IRCTC: does not show
          train running status, PNR status, or ticket booking.
        </p>

        <form
          className="filter-bar"
          onSubmit={(e) => {
            e.preventDefault();
            searchStations(queryText, selectedZone);
          }}
          style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 14 }}
        >
          <label>
            <span>Station name or code</span>
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="e.g. NDLS, Bengaluru, Howrah"
            />
          </label>
          <label>
            <span>Railway Zone</span>
            <select
              value={selectedZone}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedZone(next);
                searchStations(queryText, next);
              }}
            >
              <option value="ALL">All Zones</option>
              {stationData.zones.map((z) => (
                <option key={z.zone} value={z.zone}>
                  {z.zone} ({z.count})
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Searching…' : 'Search Stations'}
          </button>
        </form>

        {error && (
          <p role="alert" style={{ color: '#b91c1c', marginTop: 10 }}>
            {error}
          </p>
        )}
      </section>

      <section className="card">
        <h2>
          {queryText.trim() || selectedZone !== 'ALL'
            ? `Matching Stations (${totalMatched})`
            : `Sample Major Stations (${stations.length} shown of ${stationData.meta.counts.stations.toLocaleString('en-IN')})`}
        </h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Station Name</th>
                <th>Zone</th>
                <th>State</th>
                <th>Map</th>
              </tr>
            </thead>
            <tbody>
              {stations.map((st) => (
                <tr key={st.code}>
                  <td>{st.code}</td>
                  <td>{st.name}</td>
                  <td>{st.zone || '—'}</td>
                  <td>{st.state || '—'}</td>
                  <td>
                    {st.coordinates?.lat != null && st.coordinates?.lon != null ? (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${st.coordinates.lat}&mlon=${st.coordinates.lon}#map=15/${st.coordinates.lat}/${st.coordinates.lon}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Map
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Use this as an API</h2>
        <p>Query station codes, zones, and coordinates over keyless JSON without an API key.</p>
        <CodeSnippet code={`curl -s "${origin}/v1/stations?q=bengaluru"`} />
        <p>
          <Link to="/docs">Read /v1/stations &amp; /v1/zones documentation</Link>
        </p>
      </section>
    </div>
  );
}
