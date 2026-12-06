import React, { useEffect, useRef, useState } from 'react';
import JsonViewer from '../components/JsonViewer';
import { DISPLAY_UPDATED } from '../content/site';
import snapshot from '../generated/snapshot.json';

export default function StatusPage() {
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function runHealthCheck() {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setChecking(true);
    try {
      const res = await fetch('/health', { signal: ctrl.signal });
      const data = await res.json();
      setHealth({ status: res.status, payload: data });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setHealth({ status: 'error', payload: { message: err.message } });
      }
    } finally {
      if (abortRef.current === ctrl) setChecking(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h1>Dataset &amp; Service Status</h1>
        <p className="hero-lead">
          Committed station directory merged from DataMeet Railways (CC0-1.0), IamYVJ (MIT), Wikidata (CC0) and Natural Earth (public domain), served directly with zero database cold starts.
        </p>
        <p className="about-updated">{`Last updated: ${DISPLAY_UPDATED}`}</p>

        <div className="metric-grid">
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.stations.toLocaleString('en-IN')}</span>
            <span className="metric-label">Stations Total</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.with_coordinates.toLocaleString('en-IN')}</span>
            <span className="metric-label">With Coordinates</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.with_zone.toLocaleString('en-IN')}</span>
            <span className="metric-label">Assigned to Zone</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">100 / 15m</span>
            <span className="metric-label">IP Rate Limit</span>
          </div>
        </div>

        <div className="status-actions">
          <button type="button" className="btn-primary" onClick={runHealthCheck} disabled={checking}>
            {checking ? 'Checking /health...' : 'Check Live /health'}
          </button>
          <span className="mono">{`Snapshot fetched: ${snapshot.meta.fetched_at}`}</span>
        </div>

        {health ? (
          <div className="response-panel" aria-live="polite">
            <div className="response-head">
              <strong>Live /health response</strong>
              <span className="mono">{`HTTP ${health.status}`}</span>
            </div>
            <JsonViewer data={health.payload} />
          </div>
        ) : null}
      </section>
    </div>
  );
}
