import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="nav">
      <Link to="/" className="brand">
        <span className="brand-dot" aria-hidden="true" /> Donor Radar
      </Link>
      <div className="nav-links">
        <NavLink to="/requests">Live requests</NavLink>
        <NavLink to="/post">Post request</NavLink>
        {user && <NavLink to="/my-requests">My requests</NavLink>}
        {user && <NavLink to="/accepted">Accepted</NavLink>}
        {user && <NavLink to="/profile">My profile</NavLink>}
      </div>
      {user ? (
        <button className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate('/'); }}>
          Sign out
        </button>
      ) : (
        <Link className="btn btn-ghost btn-sm" to="/login">Sign in</Link>
      )}
    </nav>
  );
}
