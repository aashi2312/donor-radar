import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import RequestCard from '../components/RequestCard.jsx';
import RequestDetails from '../components/RequestDetails.jsx';

export default function Accepted() {
  const [mine, setMine] = useState(null);
  const [accepted, setAccepted] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/requests/mine').then((d) => setMine(d.requests)).catch((e) => setError(e.message));
    api('/requests/accepted-by-me').then((d) => setAccepted(d.requests)).catch((e) => setError(e.message));
  }, []);

  const people = (mine || []).flatMap((r) => r.acceptedDonors.map((d) => ({ ...d, request: r })));

  return (
    <div className="page wide">
      <h1>Accepted</h1>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="two-col">
        <div className="stack">
          <h3 className="t">People who accepted my requests</h3>
          {mine && people.length === 0 && <div className="card empty">Nobody has accepted yet. Donors nearby are alerted when you post.</div>}
          {people.map((d) => (
            <div className="card" key={`${d.request.id}-${d.id}`}>
              <div className="row-between">
                <b>{d.name}</b>
                <span className="chip chip-green">{d.bloodGroup}</span>
              </div>
              <p className="muted small">Accepted your {d.request.bloodGroup} request at {d.request.hospital}{d.city ? ` · ${d.city}` : ''}</p>
              <div className="row-between line"><span className="muted small">Phone</span>{d.phone ? <a href={`tel:${d.phone}`}>{d.phone}</a> : <span className="muted">No phone</span>}</div>
            </div>
          ))}
        </div>
        <div className="stack">
          <h3 className="t">Requests I accepted</h3>
          {accepted && accepted.length === 0 && <div className="card empty">You have not accepted a request yet. <Link to="/requests">Browse live requests</Link></div>}
          {accepted?.map((r) => (
            <RequestCard key={r.id} r={r}>
              <RequestDetails details={r.details} />
              <div className="row gap-sm top-gap"><Link className="btn btn-ghost btn-sm" to={`/requests/${r.id}`}>Open</Link></div>
            </RequestCard>
          ))}
        </div>
      </div>
    </div>
  );
}
