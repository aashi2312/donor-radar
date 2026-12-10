import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import RequestCard from '../components/RequestCard.jsx';
import RequestDetails from '../components/RequestDetails.jsx';
import { useToast } from '../toast.jsx';

const STATUS_LABEL = { open: 'Open', fulfilled: 'Fulfilled', expired: 'Expired', cancelled: 'Cancelled' };

export default function MyRequests() {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState('');
  const toast = useToast();

  const load = useCallback(() => api('/requests/mine').then((d) => setRequests(d.requests)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (id, status) => {
    try {
      await api(`/requests/${id}/status`, { method: 'PATCH', body: { status } });
      toast(status === 'fulfilled' ? 'Marked as fulfilled. Thank you!' : 'Request cancelled.', 'ok');
      load();
    } catch (err) { toast(err.message, 'error'); }
  };

  return (
    <div className="page wide">
      <h1>My requests</h1>
      <p className="muted">Everything you have posted, and who has said yes.</p>
      {error && <div className="alert" role="alert">{error}</div>}
      {!requests && !error && <p className="muted">Loading...</p>}
      {requests && requests.length === 0 && <div className="card empty">You have not posted a request yet. <Link to="/post">Post one</Link></div>}
      <div className="stack">
        {requests?.map((r) => (
          <RequestCard key={r.id} r={r}>
            <div className="row gap-sm top-gap wrap">
              <span className={`chip ${r.status === 'open' ? 'chip-green' : ''}`}>{STATUS_LABEL[r.status]}</span>
              <span className="muted small">{r.acceptedDonors.length} accepted, {r.declinedCount} declined</span>
            </div>
            <RequestDetails details={r.details} />
            {r.acceptedDonors.length > 0 && (
              <div className="top-gap">
                <div className="muted small">Donors who said yes</div>
                {r.acceptedDonors.map((d) => (
                  <div key={d.id} className="row-between line">
                    <div><b>{d.name}</b> <span className="muted small">{d.bloodGroup}{d.city ? `, ${d.city}` : ''}</span></div>
                    {d.phone ? <a href={`tel:${d.phone}`}>{d.phone}</a> : <span className="muted">No phone</span>}
                  </div>
                ))}
              </div>
            )}
            <div className="row gap-sm top-gap">
              <Link className="btn btn-ghost btn-sm" to={`/requests/${r.id}`}>Open</Link>
              {r.status === 'open' && <button className="btn btn-sm" onClick={() => setStatus(r.id, 'fulfilled')}>Mark fulfilled</button>}
              {r.status === 'open' && <button className="btn btn-ghost btn-sm" onClick={() => setStatus(r.id, 'cancelled')}>Cancel</button>}
            </div>
          </RequestCard>
        ))}
      </div>
    </div>
  );
}
