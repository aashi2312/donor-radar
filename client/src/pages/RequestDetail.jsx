import { useEffect, useState, useCallback } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import RequestCard from '../components/RequestCard.jsx';
import { RadiusMap } from '../components/MapView.jsx';
import { useToast } from '../toast.jsx';
import RequestDetails from '../components/RequestDetails.jsx';

const RADIUS = { critical: 25, urgent: 15, planned: 10 };

export default function RequestDetail() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const d = await api(`/requests/${id}`);
      setData(d);
      if (d.isOwner) setMatches((await api(`/requests/${id}/matches`)).matches);
    } catch (err) { setError(err.message); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const act = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); await load(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const setStatus = (status) => act(() => api(`/requests/${id}/status`, { method: 'PATCH', body: { status } }));
  const respond = async (action) => {
    setBusy(true); setError('');
    try {
      await api(`/requests/${id}/respond`, { method: 'POST', body: { action } });
      if (action === 'decline') {
        toast('Request rejected. It will not show up for you again.', 'info');
        navigate('/requests');
        return;
      }
      toast('Thank you! The requester has been notified and the contact number is now unlocked.', 'ok');
      await load();
    } catch (err) { setError(err.message); toast(err.message, 'error'); } finally { setBusy(false); }
  };

  if (error && !data) return <div className="page"><div className="alert" role="alert">{error}</div></div>;
  if (!data) return <div className="page"><p className="muted">Loading...</p></div>;

  const r = data.request;

  return (
    <div className="page wide">
      <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>Back</button>
      <div className="two-col top-gap">
        <div className="stack">
          <RequestCard r={r} />
          {data.details && (data.details.patientName || data.details.address || data.details.contactPhone) && (
            <div className="card"><h3 className="t">Request details</h3><RequestDetails details={data.details} /></div>
          )}
          {error && <div className="alert" role="alert">{error}</div>}
          {state?.matchedDonors !== undefined && (
            <div className="card ok-card">Request posted. {state.matchedDonors} compatible donor{state.matchedDonors === 1 ? '' : 's'} found nearby and alerted.</div>
          )}

          {data.isOwner ? (
            <>
              <div className="card">
                <h3 className="t">Donors who said yes</h3>
                {data.acceptedDonors.length === 0 && <p className="muted">No one yet. Donors are alerted by email and in the app.</p>}
                {data.acceptedDonors.map((d) => (
                  <div key={d.id} className="row-between line">
                    <div><b>{d.name}</b> <span className="muted small">{d.bloodGroup}{d.city ? `, ${d.city}` : ''}</span></div>
                    <span>{d.phone ? <a href={`tel:${d.phone}`}>{d.phone}</a> : <span className="muted">No phone</span>}</span>
                  </div>
                ))}
              </div>
              {r.status === 'open' && (
                <div className="row gap">
                  <button className="btn" disabled={busy} onClick={() => setStatus('fulfilled')}>Mark as fulfilled</button>
                  <button className="btn btn-ghost" disabled={busy} onClick={() => setStatus('cancelled')}>Cancel request</button>
                </div>
              )}
              {r.status !== 'open' && <p className="muted">This request is {r.status}.</p>}
            </>
          ) : (
            r.status === 'open' && (
              data.myResponse === 'accepted'
                ? <div className="card ok-card">You accepted this request. Please call the contact number above and confirm with the hospital.</div>
                : (
                  <div className="row gap">
                    <button className="btn" disabled={busy} onClick={() => respond('accept')}>I can donate</button>
                    <button className="btn btn-ghost" disabled={busy} onClick={() => respond('decline')}>Reject</button>
                  </div>
                )
            )
          )}
        </div>

        <div className="stack">
          {r.location && <RadiusMap center={r.location} radiusKm={RADIUS[r.urgency]} />}
          {data.isOwner && (
            <div className="card">
              <h3 className="t">Matched donors ({matches.length})</h3>
              <p className="muted small">Compatible, available and outside the cooldown. Contact details stay hidden until a donor accepts.</p>
              {matches.length === 0 && <p className="muted">No donors in range yet.</p>}
              {matches.map((m) => (
                <div key={m.id} className="row-between line">
                  <div><b>{m.displayName}</b> <span className="muted small">{m.bloodGroup}{m.daysSinceLastDonation !== null ? `, last gave ${m.daysSinceLastDonation} days ago` : ', first-time donor'}</span></div>
                  <div className="right"><b>{m.distanceKm} km</b><div className="muted small">{m.responseStatus === 'accepted' ? 'Accepted' : m.responseStatus === 'declined' ? 'Declined' : 'Alerted'}</div></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
