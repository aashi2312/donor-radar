import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';
import { useAuth } from '../auth.jsx';
import FormField from '../components/FormField.jsx';
import BloodGroupPicker from '../components/BloodGroupPicker.jsx';
import { LocationPicker } from '../components/MapView.jsx';
import RequestCard from '../components/RequestCard.jsx';
import RequestDetails from '../components/RequestDetails.jsx';
import { getBrowserLocation } from '../utils.js';
import { useToast } from '../toast.jsx';

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name, phone: user.phone || '', city: user.city || '', bloodGroup: user.bloodGroup || '', lastDonationDate: toDateInput(user.lastDonationDate),
  });
  const [point, setPoint] = useState(user.location);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [incoming, setIncoming] = useState({ requests: [], profileComplete: true });
  const [actionError, setActionError] = useState({});
  const [busy, setBusy] = useState(false);
  const [donating, setDonating] = useState(false);
  const toast = useToast();
  const set =(k) => (e) => setForm({ ...form, [k]: e.target.value });

  const loadIncoming = useCallback(() => api('/requests/incoming').then(setIncoming).catch(() => {}), []);
  useEffect(() => { loadIncoming(); }, [loadIncoming, user.bloodGroup, user.location?.lat]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setFieldErrors({}); setMessage({ type: '', text: '' });
    try {
      const body = { name: form.name, phone: form.phone, city: form.city };
      if (form.bloodGroup) body.bloodGroup = form.bloodGroup;
      if (form.lastDonationDate) body.lastDonationDate = form.lastDonationDate;
      if (point) { body.latitude = point.lat; body.longitude = point.lng; }
      Object.keys(body).forEach((k) => body[k] === '' && delete body[k]);
      const d = await api('/donors/me', { method: 'PUT', body });
      setUser(d.user);
      setMessage({ type: 'ok', text: 'Profile saved.' });
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setMessage({ type: 'error', text: err.message });
    } finally { setBusy(false); }
  };

  const toggleAvailability = async () => {
    try {
      const d = await api('/donors/me/availability', { method: 'PATCH', body: { isAvailable: !user.isAvailable } });
      setUser(d.user);
    } catch (err) { setMessage({ type: 'error', text: err.message }); }
  };

  const markDonated = async () => {
    setDonating(true);
    try {
      const d = await api('/donors/me/donated', { method: 'PATCH' });
      setUser(d.user);
      // Keep the form in sync so a later "Save profile" does not send the old date back
      setForm((f) => ({ ...f, lastDonationDate: toDateInput(d.user.lastDonationDate) }));
      toast(`Thank you for donating! Your ${d.user.eligibility.cooldownDays}-day cooldown has started.`, 'ok');
    } catch (err) { toast(err.message, 'error'); } finally { setDonating(false); }
  };

  const useMyLocation = async () => {
    try { setPoint(await getBrowserLocation()); } catch (err) { setMessage({ type: 'error', text: err.message }); }
  };

  const respond = async (id, action) => {
    setActionError((a) => ({ ...a, [id]: '' }));
    try {
      await api(`/requests/${id}/respond`, { method: 'POST', body: { action } });
      // A declined request disappears from the list right away
      if (action === 'decline') setIncoming((cur) => ({ ...cur, requests: cur.requests.filter((r) => r.id !== id) }));
      else await loadIncoming();
    }
    catch (err) { setActionError((a) => ({ ...a, [id]: err.message })); }
  };

  const el = user.eligibility;

  return (
    <div className="page wide">
      <h1>My donor profile</h1>
      <div className="two-col">
        <div className="stack">
          <div className="card">
            <div className="row-between">
              <div>
                <div className="muted small">Blood group</div>
                <div className="big-group">{user.bloodGroup || '--'}</div>
              </div>
              <span className={`chip ${el.eligible ? 'chip-green' : 'chip-amber'}`}>{el.eligible ? 'Eligible to donate' : `Eligible in ${el.daysUntilEligible} days`}</span>
            </div>
            <p className="muted small">
              {user.lastDonationDate ? `Last donated ${toDateInput(user.lastDonationDate)}. ` : 'No donation recorded. '}
              The cooldown is {el.cooldownDays} days.
            </p>
            {toDateInput(user.lastDonationDate) === toDateInput(new Date())
              ? <button type="button" className="btn btn-sm btn-done" disabled aria-live="polite">&#10003; Donation recorded today</button>
              : <button type="button" className="btn btn-ghost btn-sm" disabled={donating} onClick={markDonated}>{donating ? 'Saving...' : 'I donated today'}</button>}
            <div className="row-between line">
              <span>Available for requests</span>
              <button className={`switch ${user.isAvailable ? 'on' : ''}`} role="switch" aria-checked={user.isAvailable} aria-label="Available for requests" onClick={toggleAvailability}><span /></button>
            </div>
          </div>

          <form className="card form" onSubmit={save} noValidate>
            <h3 className="t">Edit details</h3>
            <FormField label="Name" error={fieldErrors.name}><input value={form.name} onChange={set('name')} /></FormField>
            <FormField label="Phone" error={fieldErrors.phone}><input value={form.phone} onChange={set('phone')} inputMode="tel" /></FormField>
            <FormField label="City" error={fieldErrors.city}><input value={form.city} onChange={set('city')} /></FormField>
            <BloodGroupPicker value={form.bloodGroup} onChange={(g) => setForm({ ...form, bloodGroup: g })} />
            <FormField label="Last donation date" error={fieldErrors.lastDonationDate}><input type="date" max={toDateInput(new Date())} value={form.lastDonationDate} onChange={set('lastDonationDate')} /></FormField>
            <div className="row-between"><span className="label">Your area</span><button type="button" className="btn btn-ghost btn-sm" onClick={useMyLocation}>Use my location</button></div>
            <LocationPicker value={point} onChange={setPoint} height={240} />
            <span className="hint">Saved rounded to about 1 km. Nobody sees your exact position.</span>
            {message.text && <div className={message.type === 'ok' ? 'card ok-card' : 'alert'} role="status">{message.text}</div>}
            <button className="btn" disabled={busy}>{busy ? 'Saving...' : 'Save profile'}</button>
          </form>
        </div>

        <div className="stack">
          <h3 className="t">Requests near you</h3>
          {!incoming.profileComplete && <div className="alert">Set your blood group and area to see requests you can help with.</div>}
          {incoming.profileComplete && incoming.requests.length === 0 && <div className="card empty">No compatible open requests within 25 km.</div>}
          {incoming.profileComplete && incoming.eligible === false && <div className="alert">You are in the donation cooldown for {incoming.daysUntilEligible} more day(s), so you cannot accept yet.</div>}
          {incoming.requests.map((r) => (
            <RequestCard key={r.id} r={r}>
              <RequestDetails details={r.details} />
              <div className="row gap-sm top-gap">
                {r.myResponse === 'accepted' ? <span className="chip chip-green">You accepted</span> : (
                  <>
                    <button className="btn btn-sm" onClick={() => respond(r.id, 'accept')}>Accept</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => respond(r.id, 'decline')}>Decline</button>
                  </>
                )}
              </div>
              {actionError[r.id] && <span className="error" role="alert">{actionError[r.id]}</span>}
            </RequestCard>
          ))}
        </div>
      </div>
    </div>
  );
}
