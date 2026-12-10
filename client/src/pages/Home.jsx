import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Home() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api('/stats').then(setStats).catch(() => setStats(null)); }, []);

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <span className="chip chip-red">Emergency blood network</span>
          <h1 className="display">When every minute counts, find the nearest donor.</h1>
          <p className="lead">
            Post an urgent request and Donor Radar alerts compatible, eligible donors around the hospital, closest first.
          </p>
          <div className="row gap">
            <Link className="btn" to="/post">Request blood</Link>
            <Link className="btn btn-ghost" to="/register">Become a donor</Link>
          </div>
          {stats && (
            <dl className="stats">
              <div><dt>Open requests</dt><dd>{stats.openRequests}</dd></div>
              <div><dt>Donors ready</dt><dd>{stats.readyDonors}</dd></div>
              <div><dt>Fulfilled</dt><dd>{stats.fulfilledRequests}</dd></div>
            </dl>
          )}
        </div>
        <div className="radar" aria-hidden="true">
          <div className="radar-ring r1" /><div className="radar-ring r2" /><div className="radar-ring r3" />
          <div className="radar-sweep" />
          <span className="radar-dot center" />
          <span className="radar-dot d1" /><span className="radar-dot d2" /><span className="radar-dot d3" /><span className="radar-dot d4" />
        </div>
      </section>

      <section className="grid-3">
        <div className="card"><h3 className="t">1. Post</h3><p className="muted">Blood group, units, hospital and how urgent it is.</p></div>
        <div className="card"><h3 className="t">2. Match</h3><p className="muted">Compatible donors outside the 90-day cooldown, ranked by distance.</p></div>
        <div className="card"><h3 className="t">3. Respond</h3><p className="muted">A donor accepts, and only then are contact details shared.</p></div>
      </section>

      {stats && stats.responses && (
        <section className="insights">
          <h2 className="t">Network insights</h2>
          <div className="insight-kpis">
            <div className="card"><div className="muted small">Registered donors</div><div className="big-group">{stats.totalDonors}</div></div>
            <div className="card"><div className="muted small">Donors said yes</div><div className="big-group">{stats.responses.accepted}</div></div>
            <div className="card"><div className="muted small">Donors declined</div><div className="big-group">{stats.responses.declined}</div></div>
            <div className="card"><div className="muted small">Acceptance rate</div><div className="big-group">{stats.responses.acceptanceRate === null ? '--' : `${stats.responses.acceptanceRate}%`}</div></div>
            <div className="card"><div className="muted small">Requests fulfilled</div><div className="big-group">{stats.fulfillmentRate === null ? '--' : `${stats.fulfillmentRate}%`}</div></div>
          </div>
          <div className="card">
            <h3 className="t">Ready donors by blood group</h3>
            {Object.entries(stats.readyDonorsByGroup).map(([g, n]) => (
              <div className="bar-row" key={g}><b>{g}</b><div className="bar"><i style={{ width: `${(n / Math.max(...Object.values(stats.readyDonorsByGroup))) * 100}%` }} /></div><span>{n}</span></div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
