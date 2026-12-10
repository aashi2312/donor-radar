import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import FormField from '../components/FormField.jsx';
import BloodGroupPicker from '../components/BloodGroupPicker.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', city: '', bloodGroup: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(''); setFieldErrors({});
    try {
      const payload = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
      await register(payload);
      navigate('/profile', { replace: true }); // finish donor profile (location etc.)
    } catch (err) {
      setError(err.message); setFieldErrors(err.fieldErrors || {});
    } finally { setBusy(false); }
  };

  return (
    <div className="page narrow">
      <form className="card form" onSubmit={submit} noValidate>
        <h1>Create your account</h1>
        <p className="muted">Donate, request blood, or both. You can set your location on the next screen.</p>
        {error && !Object.keys(fieldErrors).length && <div className="alert" role="alert">{error}</div>}
        <FormField label="Full name" error={fieldErrors.name}><input value={form.name} onChange={set('name')} autoComplete="name" /></FormField>
        <FormField label="Email" error={fieldErrors.email}><input type="email" value={form.email} onChange={set('email')} autoComplete="email" /></FormField>
        <FormField label="Password" error={fieldErrors.password} hint="At least 8 characters"><input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" /></FormField>
        <FormField label="Phone" error={fieldErrors.phone}><input value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" /></FormField>
        <FormField label="City" error={fieldErrors.city}><input value={form.city} onChange={set('city')} /></FormField>
        <BloodGroupPicker value={form.bloodGroup} onChange={(g) => setForm({ ...form, bloodGroup: g })} label="Blood group (needed to donate)" />
        {fieldErrors.bloodGroup && <span className="error">{fieldErrors.bloodGroup}</span>}
        <button className="btn" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
        <p className="muted small">Already registered? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
