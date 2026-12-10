// Tiny schema-based request validator. Each rule says what a field must look like.
// It cleans the values (trim, lowercase email, cast numbers) and returns 400 with a
// per-field error list when anything is wrong.
const AppError = require('./AppError');
const { BLOOD_GROUPS } = require('./compatibility');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9]{7,15}$/;

const validateBody = (spec) => (req, _res, next) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const errors = [];
  const clean = {};

  for (const [field, rule] of Object.entries(spec)) {
    let value = body[field];
    const label = rule.label || field;
    const empty = value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

    if (empty) {
      if (rule.required) errors.push({ field, message: `${label} is required` });
      continue;
    }

    const fail = (message) => errors.push({ field, message });

    switch (rule.type) {
      case 'string': {
        if (typeof value !== 'string') { fail(`${label} must be text`); continue; }
        value = value.trim();
        if (rule.min && value.length < rule.min) { fail(`${label} must be at least ${rule.min} characters`); continue; }
        if (rule.max && value.length > rule.max) { fail(`${label} must be at most ${rule.max} characters`); continue; }
        if (rule.pattern && !rule.pattern.test(value)) { fail(rule.patternMessage || `${label} is not valid`); continue; }
        break;
      }
      case 'email': {
        value = String(value).trim().toLowerCase();
        if (!EMAIL_RE.test(value)) { fail('Enter a valid email address'); continue; }
        break;
      }
      case 'phone': {
        value = String(value).replace(/[\s-]/g, '');
        if (!PHONE_RE.test(value)) { fail('Enter a valid phone number (7 to 15 digits)'); continue; }
        break;
      }
      case 'password': {
        if (typeof value !== 'string' || value.length < 8) { fail('Password must be at least 8 characters'); continue; }
        if (value.length > 72) { fail('Password must be at most 72 characters'); continue; }
        break;
      }
      case 'number': {
        value = Number(value);
        if (!Number.isFinite(value)) { fail(`${label} must be a number`); continue; }
        if (rule.integer && !Number.isInteger(value)) { fail(`${label} must be a whole number`); continue; }
        if (rule.min !== undefined && value < rule.min) { fail(`${label} must be at least ${rule.min}`); continue; }
        if (rule.max !== undefined && value > rule.max) { fail(`${label} must be at most ${rule.max}`); continue; }
        break;
      }
      case 'boolean': {
        if (value === true || value === 'true') value = true;
        else if (value === false || value === 'false') value = false;
        else { fail(`${label} must be true or false`); continue; }
        break;
      }
      case 'date': {
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) { fail(`${label} must be a valid date`); continue; }
        if (rule.notFuture && d.getTime() > Date.now()) { fail(`${label} cannot be in the future`); continue; }
        value = d;
        break;
      }
      case 'enum': {
        if (!rule.values.includes(value)) { fail(`${label} must be one of: ${rule.values.join(', ')}`); continue; }
        break;
      }
      default:
        break;
    }
    clean[field] = value;
  }

  if (errors.length) return next(new AppError('Validation failed', 400, errors));
  req.body = clean;
  return next();
};

// Reusable rule fragments
const rules = {
  bloodGroup: (required = false) => ({ type: 'enum', values: BLOOD_GROUPS, required, label: 'Blood group' }),
  latitude: (required = false) => ({ type: 'number', min: -90, max: 90, required, label: 'Latitude' }),
  longitude: (required = false) => ({ type: 'number', min: -180, max: 180, required, label: 'Longitude' }),
};

module.exports = { validateBody, rules };
