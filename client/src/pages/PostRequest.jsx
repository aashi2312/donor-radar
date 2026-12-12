import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';
import FormField from '../components/FormField.jsx';
import BloodGroupPicker from '../components/BloodGroupPicker.jsx';
import { LocationPicker } from '../components/MapView.jsx';
import { URGENCY, getBrowserLocation } from '../utils.js';

export default function PostRequest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ bloodGroup: '', units: 1, hospital: '', patientName: '', contactPhone: user?.phone || '', address: '', city: user?.city || '', urgency: 'urgent', note: '' });
  const [point, setPoint] = useState(null);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const useMyLocation = async () => {
    try { setPoint(await getBrowserLocation()); setError(''); } catch (err) { setError(err.message); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setFieldErrors({});
    if (!point) return setError('Choose the hospital location: click the map or use your location.');
    setBusy(true);
    try {
      const body = { ...form, units: Number(form.units), latitude: point.lat, longitude: point.lng };
      if (!body.note) delete body.note;
      if (!body.city) delete body.city;
      const d = await api('/requests', { method: 'POST', body });
      navigate(`/requests/${d.request.id}`, { state: { matchedDonors: d.matchedDonors } });
    } catch (err) {
      setError(err.message); setFieldErrors(err.fieldErrors || {});
    } finally { setBusy(false); }
  };

  return (
    <div className="page wide">
      <h1>Post an urgent request</h1>
      <form className="two-col" onSubmit={submit} noValidate>
        <div className="card form">
          <BloodGroupPicker value={form.bloodGroup} onChange={(g) => setForm({ ...form, bloodGroup: g })} label="Blood group needed" />
          {fieldErrors.bloodGroup && <span className="error">{fieldErrors.bloodGroup}</span>}
          <FormField label="Hospital" error={fieldErrors.hospital}><input value={form.hospital} onChange={set('hospital')} placeholder="e.g. SMS Hospital" /></FormField>
          <FormField label="Hospital address (ward / street)" error={fieldErrors.address}><input value={form.address} onChange={set('address')} placeholder="e.g. JLN Marg, Jaipur - Ward 4" /></FormField>
          <div className="two-inputs">
            <FormField label="Patient name" error={fieldErrors.patientName}><input value={form.patientName} onChange={set('patientName')} /></FormField>
            <FormField label="Contact number" error={fieldErrors.contactPhone}><input value={form.contactPhone} onChange={set('contactPhone')} inputMode="tel" placeholder="+91..." /></FormField>
          </div>
          <span className="hint">Signed-in donors see these details before accepting. They are never shown on the public list or map.</span>
          <div className="two-inputs">
            <FormField label="Units" error={fieldErrors.units}><input type="number" min="1" max="10" value={form.units} onChange={set('units')} /></FormField>
            <FormField label="City" error={fieldErrors.city}><input value={form.city} onChange={set('city')} /></FormField>
          </div>
          <div className="field">
            <span className="label" id="urg">Urgency</span>
            <div className="chips" role="radiogroup" aria-labelledby="urg">
              {Object.entries(URGENCY).map(([key, u]) => (
                <button type="button" key={key} role="radio" aria-checked={form.urgency === key} className={`chip chip-btn ${form.urgency === key ? 'active' : ''}`} onClick={() => setForm({ ...form, urgency: key })}>{u.label}</button>
              ))}
            </div>
            <span className="hint">Critical: 3 hours, searches 25 km. Urgent: 12 hours, 15 km. Planned: 3 days, 10 km.</span>
          </div>
          <FormField label="Note (optional)" error={fieldErrors.note}><textarea rows="2" maxLength="300" value={form.note} onChange={set('note')} /></FormField>
          {error && <div className="alert" role="alert">{error}</div>}
          <button className="btn" disabled={busy}>{busy ? 'Posting...' : 'Alert nearby donors'}</button>
        </div>

        <div className="card form">
          <div className="row-between"><span className="label">Hospital location</span><button type="button" className="btn btn-ghost btn-sm" onClick={useMyLocation}>Use my location</button></div>
          <LocationPicker value={point} onChange={setPoint} height={360} />
          <span className="hint">{point ? `Selected: ${point.lat.toFixed(3)}, ${point.lng.toFixed(3)}` : 'Click the map at the hospital. Only the hospital area is used, never a home address.'}</span>
        </div>
      </form>
    </div>
  );
}
