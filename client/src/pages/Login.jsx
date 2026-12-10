import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import FormField from '../components/FormField.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(''); setFieldErrors({});
    try {
      await login(form.email, form.password);
      navigate(location.state?.from || '/requests', { replace: true });
    } catch (err) {
      setError(err.message); setFieldErrors(err.fieldErrors || {});
    } finally { setBusy(false); }
  };

  return (
    <div className="page narrow">
      <form className="card form" onSubmit={submit} noValidate>
        <h1>Sign in</h1>
        {error && !Object.keys(fieldErrors).length && <div className="alert" role="alert">{error}</div>}
        <FormField label="Email" error={fieldErrors.email}>
          <input type="email" value={form.email} autoComplete="email" onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </FormField>
        <FormField label="Password" error={fieldErrors.password}>
          <input type="password" value={form.password} autoComplete="current-password" onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </FormField>
        <button className="btn" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
        <p className="muted small">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </div>
  );
}
