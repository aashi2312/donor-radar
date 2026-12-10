import { URGENCY } from '../utils.js';
import Countdown from './Countdown.jsx';

export default function RequestCard({ r, active, onClick, children }) {
  const u = URGENCY[r.urgency];
  return (
    <article className={`card request-card ${active ? 'active' : ''}`} onClick={onClick}>
      <div className="row-between">
        <span className={`chip ${u.chip}`}>{u.label}</span>
        <Countdown to={r.neededBy} color={u.color} />
      </div>
      <h3 className="request-title">{r.bloodGroup} needed, {r.units} unit{r.units > 1 ? 's' : ''}</h3>
      <p className="muted small">
        {r.hospital}{r.city ? `, ${r.city}` : ''}
        {r.distanceKm !== null && r.distanceKm !== undefined ? ` · ${r.distanceKm} km away` : ''}
      </p>
      {r.note && <p className="small">{r.note}</p>}
      {r.acceptedCount > 0 && <p className="small ok-text">{r.acceptedCount} donor{r.acceptedCount > 1 ? 's' : ''} said yes</p>}
      {children}
    </article>
  );
}
