import { useEffect, useState } from 'react';
import { timeLeft } from '../utils.js';

// Ticks every second so deadlines feel live.
export default function Countdown({ to, color }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const t = timeLeft(to, now);
  return <b className="countdown" style={{ color: t.expired ? undefined : color }}>{t.label}</b>;
}
