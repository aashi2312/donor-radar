import { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';
import { RequestsMap } from '../components/MapView.jsx';
import RequestCard from '../components/RequestCard.jsx';
import { canDonate, getBrowserLocation } from '../utils.js';
import { useToast } from '../toast.jsx';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'critical', label: 'Critical' },
  { id: 'near', label: 'Within 10 km' },
  { id: 'compatible', label: 'Compatible with me' },
];

export default function LiveRequests() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [requests, setRequests] = useState([]);
  const [center, setCenter] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState({});
  const [mine, setMine] = useState({ accepted: [], declined: [] });
  const [ownIds, setOwnIds] = useState([]);
  const toast = useToast();

  const load = useCallback(async () => {
    setError('');
    try {
      let query = '';
      if (filter === 'critical') query = '?urgency=critical';
      if (filter === 'near') {
        const here = center || user?.location || (await getBrowserLocation());
        setCenter(here);
        query = `?lat=${here.lat}&lng=${here.lng}&radiusKm=10`;
      }
      const d = await api(`/requests${query}`);
      setRequests(d.requests);
    } catch (err) {
      setError(err.message);
      if (filter === 'near') setFilter('all');
    } finally { setLoading(false); }
  }, [filter, center, user]);

  useEffect(() => {
    if (!user) return;
    api('/requests/my-responses').then(setMine).catch(() => {});
    api('/requests/mine').then((d) => setOwnIds(d.requests.map((x) => x.id))).catch(() => {});
  }, [user]);
  useEffect(() => { load(); }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const id = setInterval(load, 30000); return () => clearInterval(id); }, [load]); // refresh every 30 s

  const visible = useMemo(() => {
    const notRejected = requests.filter((r) => !mine.declined.includes(r.id)); // rejected requests disappear
    return filter === 'compatible' && user?.bloodGroup ? notRejected.filter((r) => canDonate(user.bloodGroup, r.bloodGroup)) : notRejected;
  }, [filter, requests, user, mine]);

  const donate = async (e, id) => {
    e.stopPropagation();
    if (!user) return navigate('/login', { state: { from: '/requests' } });
    setActionError((a) => ({ ...a, [id]: '' }));
    try {
      await api(`/requests/${id}/respond`, { method: 'POST', body: { action: 'accept' } });
      setMine((m) => ({ ...m, accepted: [...m.accepted, id] }));
      toast('Thank you! The requester has been notified. Open Details to see the contact number.', 'ok');
      await load();
    } catch (err) {
      setActionError((a) => ({ ...a, [id]: err.message }));
      toast(err.message, 'error');
    }
  };

  const reject = async (e, id) => {
    e.stopPropagation();
    if (!user) return navigate('/login', { state: { from: '/requests' } });
    try {
      await api(`/requests/${id}/respond`, { method: 'POST', body: { action: 'decline' } });
      setMine((m) => ({ ...m, declined: [...m.declined, id] }));
      toast('Request rejected. It will not show up for you again.', 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="page wide">
      <div className="row-between wrap">
        <div>
          <h1>Live requests</h1>
          <p className="muted">Open requests, soonest deadline first. The list refreshes every 30 seconds.</p>
        </div>
        <div className="chips" role="group" aria-label="Filters">
          {FILTERS.map((f) => (
            <button key={f.id} className={`chip chip-btn ${filter === f.id ? 'active' : ''}`} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
      </div>

      {error && <div className="alert" role="alert">{error}</div>}
      {filter === 'compatible' && !user?.bloodGroup && <div className="alert">Sign in and set your blood group to use this filter.</div>}

      <div className="split">
        <div className="list">
          {loading && <p className="muted">Loading...</p>}
          {!loading && visible.length === 0 && <div className="card empty">No open requests match this filter right now.</div>}
          {visible.map((r) => (
            <RequestCard key={r.id} r={r} active={r.id === selected} onClick={() => setSelected(r.id)}>
              <div className="row gap-sm top-gap">
                {ownIds.includes(r.id)
                  ? <><span className="chip">Your request</span><button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate('/my-requests'); }}>Manage</button></>
                  : mine.accepted.includes(r.id)
                  ? <span className="chip chip-green">You accepted</span>
                  : (
                    <>
                      <button className="btn btn-sm" onClick={(e) => donate(e, r.id)}>I can donate</button>
                      <button className="btn btn-ghost btn-sm" onClick={(e) => reject(e, r.id)}>Reject</button>
                    </>
                  )}
                {user && <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/requests/${r.id}`); }}>Details</button>}
              </div>
              {actionError[r.id] && <span className="error" role="alert">{actionError[r.id]}</span>}
            </RequestCard>
          ))}
        </div>
        <div className="map-col">
          <RequestsMap requests={visible} center={center} highlightId={selected} onSelect={setSelected} />
          <p className="muted small">Pins show hospitals. Donor locations are never shown on the map.</p>
        </div>
      </div>
    </div>
  );
}
