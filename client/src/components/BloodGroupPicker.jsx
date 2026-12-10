import { BLOOD_GROUPS } from '../utils.js';

export default function BloodGroupPicker({ value, onChange, label = 'Blood group' }) {
  return (
    <div className="field">
      <span className="label" id="bg-label">{label}</span>
      <div className="chips" role="radiogroup" aria-labelledby="bg-label">
        {BLOOD_GROUPS.map((g) => (
          <button
            type="button"
            key={g}
            role="radio"
            aria-checked={value === g}
            className={`group-chip ${value === g ? 'active' : ''}`}
            onClick={() => onChange(g)}
          >
            {g}
          </button>
        ))}
      </div>
    </div>
  );
}
