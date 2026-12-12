import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';
import { useSiteOrigin } from '../lib/site';

export default function HomePage() {
  const origin = useSiteOrigin();
  const [queryText, setQueryText] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [stations, setStations] = useState(snapshot.stations);
  const [totalMatched, setTotalMatched] = useState(snapshot.meta.counts.stations);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function runFilter(e) {
    e.preventDefault();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (queryText.trim()) params.set('q', queryText.trim());
    if (zoneFilter) params.set('zone', zoneFilter);
    if (stateFilter) params.set('state', stateFilter);
    params.set('limit', '12');

    try {
      const res = await fetch(`/v1/stations?${params.toString()}`, { signal: ctrl.signal });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || `HTTP ${res.status}`);
      } else {
        setStations(json.data);
        setTotalMatched(json.meta?.total_matched ?? json.data.length);
      }
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h1>Indian Railway Station Code API</h1>
        <p className="hero-lead">
          Keyless JSON REST API serving {snapshot.meta.counts.stations.toLocaleString('en-IN')} Indian railway station codes, zones, states, and coordinates merged from DataMeet Railways, IamYVJ, Wikidata and Natural Earth.
        </p>

        <div className="metric-grid">
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.stations.toLocaleString('en-IN')}</span>
            <span className="metric-label">Stations Indexed</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.with_coordinates.toLocaleString('en-IN')}</span>
            <span className="metric-label">With Coordinates</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">
              {snapshot.zones.filter((z) => z.zone !== 'UNASSIGNED' && z.zone !== '?').length}
            </span>
            <span className="metric-label">Named Railway Zones</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">50 km</span>
            <span className="metric-label">Max Nearby Radius</span>
          </div>
        </div>

        <div className="hero-actions">
          <Link to="/station-code-finder" className="btn-primary">
            Railway station code finder
          </Link>
          <Link to="/playground" className="btn-secondary">
            Open Playground
          </Link>
          <Link to="/docs" className="btn-secondary">
            Read API Docs
          </Link>
        </div>
      </section>

      <section className="card">
        <h2>Station Code &amp; Zone Directory</h2>
        <p className="section-sub">
          Filter stations live via <code>GET /v1/stations</code>. Showing up to 12 of {totalMatched.toLocaleString('en-IN')} matching records.
        </p>

        <form className="lookup-form" onSubmit={runFilter}>
          <div className="field-group">
            <label htmlFor="home-query">Code, Name or City</label>
            <input
              id="home-query"
              type="text"
              placeholder="e.g. NDLS, Mumbai, SBC"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />
          </div>

          <CustomSelect
            id="home-zone"
            label="Zone"
            value={zoneFilter}
            onChange={setZoneFilter}
            options={snapshot.zones.filter((z) => z.zone !== 'UNASSIGNED' && z.zone !== '?').map((z) => z.zone)}
            placeholder="All zones"
          />

          <CustomSelect
            id="home-state"
            label="State"
            value={stateFilter}
            onChange={setStateFilter}
            options={snapshot.states}
            placeholder="All states"
          />

          <div className="lookup-submit">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Searching...' : 'Search Stations'}
            </button>
          </div>
        </form>

        {error ? (
          <p className="inline-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Station Name</th>
                <th>Zone</th>
                <th>City / State</th>
                <th>Coordinates</th>
              </tr>
            </thead>
            <tbody>
              {stations.length === 0 ? (
                <tr>
                  <td colSpan={5}>No stations matched those filters. Clear a field and try again.</td>
                </tr>
              ) : (
                stations.slice(0, 12).map((st) => (
                  <tr key={st.code}>
                    <td className="mono">
                      <strong>{st.code}</strong>
                    </td>
                    <td>{st.name}</td>
                    <td>
                      <StatusBadge zone={st.zone} />
                    </td>
                    <td>{[st.city, st.state].filter(Boolean).join(', ') || '—'}</td>
                    <td className="mono">
                      {st.coordinates ? `${st.coordinates.lat.toFixed(4)}, ${st.coordinates.lon.toFixed(4)}` : 'null'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="split-grid">
        <div className="card">
          <h2>Stations by Zone</h2>
          <p className="section-sub">
            Counts returned by <code>GET /v1/zones</code> (excluding unassigned halts here).
          </p>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Stations</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.zones
                  .filter((z) => z.zone !== 'UNASSIGNED' && z.zone !== '?')
                  .slice(0, 6)
                  .map((z) => (
                    <tr key={z.zone}>
                      <td className="mono">{z.zone}</td>
                      <td className="mono">{z.count.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Quickstart Request</h2>
          <p className="section-sub">
            Resolve station codes or run nearby Haversine lookups with zero credentials.
          </p>
          <CodeSnippet language="bash" code={`curl -s "${origin}/v1/stations/NDLS"`} />
          <p className="section-sub">
            Read <Link to="/guides/resolving-station-codes-and-zones">station code &amp; zone guides</Link> or <Link to="/guides/nearby-railway-stations-haversine-lookup">nearby Haversine lookup</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
