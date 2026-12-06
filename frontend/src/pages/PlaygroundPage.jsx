import React, { useEffect, useRef, useState } from 'react';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import JsonViewer from '../components/JsonViewer';
import snapshot from '../generated/snapshot.json';
import { useSiteOrigin } from '../lib/site';

const ENDPOINTS = [
  { value: '/v1/stations', label: 'GET /v1/stations' },
  { value: '/v1/stations/nearby', label: 'GET /v1/stations/nearby' },
  { value: '/v1/stations/NDLS', label: 'GET /v1/stations/NDLS' },
  { value: '/v1/stations/CSTM', label: 'GET /v1/stations/CSTM' },
  { value: '/v1/zones', label: 'GET /v1/zones' },
  { value: '/v1/meta', label: 'GET /v1/meta' },
  { value: '/health', label: 'GET /health' },
];

export default function PlaygroundPage() {
  const origin = useSiteOrigin();
  const [endpoint, setEndpoint] = useState('/v1/stations');
  const [qVal, setQVal] = useState('');
  const [zoneVal, setZoneVal] = useState('');
  const [latVal, setLatVal] = useState('28.6423');
  const [lonVal, setLonVal] = useState('77.2200');
  const [kmVal, setKmVal] = useState('5');
  const [limitVal, setLimitVal] = useState('5');
  const [statusCode, setStatusCode] = useState(null);
  const [responseBody, setResponseBody] = useState(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  function buildPath() {
    if (endpoint === '/v1/stations') {
      const params = new URLSearchParams();
      if (qVal.trim()) params.set('q', qVal.trim());
      if (zoneVal) params.set('zone', zoneVal);
      if (limitVal.trim()) params.set('limit', limitVal.trim());
      const qs = params.toString();
      return qs ? `${endpoint}?${qs}` : endpoint;
    }
    if (endpoint === '/v1/stations/nearby') {
      const params = new URLSearchParams();
      if (latVal.trim()) params.set('lat', latVal.trim());
      if (lonVal.trim()) params.set('lon', lonVal.trim());
      if (kmVal.trim()) params.set('km', kmVal.trim());
      if (limitVal.trim()) params.set('limit', limitVal.trim());
      return `${endpoint}?${params.toString()}`;
    }
    return endpoint;
  }

  const requestPath = buildPath();

  async function executeQuery(e) {
    e?.preventDefault();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    try {
      const res = await fetch(requestPath, { signal: ctrl.signal });
      setStatusCode(res.status);
      setResponseBody(await res.json());
    } catch (err) {
      if (err.name !== 'AbortError') {
        setStatusCode(null);
        setResponseBody({ success: false, error: { code: 'NETWORK_ERROR', message: err.message } });
      }
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h1>Interactive API Playground</h1>
        <p className="hero-lead">
          Query Indian railway station records, zone counts, or Haversine nearby lookups directly from your browser.
        </p>

        <form className="playground-form" onSubmit={executeQuery}>
          <CustomSelect
            id="pg-endpoint"
            label="Endpoint"
            value={endpoint}
            onChange={setEndpoint}
            options={ENDPOINTS}
            placeholder="Select endpoint"
          />

          {endpoint === '/v1/stations' ? (
            <>
              <div className="field-group">
                <label htmlFor="pg-q">Search (q)</label>
                <input
                  id="pg-q"
                  type="text"
                  placeholder="e.g. Howrah"
                  value={qVal}
                  onChange={(e) => setQVal(e.target.value)}
                />
              </div>
              <CustomSelect
                id="pg-zone"
                label="Zone"
                value={zoneVal}
                onChange={setZoneVal}
                options={snapshot.zones.filter((z) => z.zone !== 'UNASSIGNED' && z.zone !== '?').map((z) => z.zone)}
                placeholder="Any zone"
              />
              <div className="field-group">
                <label htmlFor="pg-limit">Limit</label>
                <input
                  id="pg-limit"
                  type="number"
                  min="1"
                  max="100"
                  value={limitVal}
                  onChange={(e) => setLimitVal(e.target.value)}
                />
              </div>
            </>
          ) : null}

          {endpoint === '/v1/stations/nearby' ? (
            <>
              <div className="field-group">
                <label htmlFor="pg-lat">Latitude</label>
                <input id="pg-lat" type="text" value={latVal} onChange={(e) => setLatVal(e.target.value)} />
              </div>
              <div className="field-group">
                <label htmlFor="pg-lon">Longitude</label>
                <input id="pg-lon" type="text" value={lonVal} onChange={(e) => setLonVal(e.target.value)} />
              </div>
              <div className="field-group">
                <label htmlFor="pg-km">Radius km (max 50)</label>
                <input id="pg-km" type="number" min="1" max="50" value={kmVal} onChange={(e) => setKmVal(e.target.value)} />
              </div>
              <div className="field-group">
                <label htmlFor="pg-nearby-limit">Limit</label>
                <input
                  id="pg-nearby-limit"
                  type="number"
                  min="1"
                  max="100"
                  value={limitVal}
                  onChange={(e) => setLimitVal(e.target.value)}
                />
              </div>
            </>
          ) : null}

          <div className="lookup-submit">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>

        <CodeSnippet language="bash" code={`curl -s "${origin}${requestPath}"`} />

        {responseBody ? (
          <div className="response-panel" aria-live="polite">
            <div className="response-head">
              <strong>Response</strong>
              {statusCode ? <span className="mono">{`HTTP ${statusCode}`}</span> : null}
            </div>
            <JsonViewer data={responseBody} />
          </div>
        ) : (
          <p className="section-sub">Click Send Request to inspect the live JSON response.</p>
        )}
      </section>
    </div>
  );
}
