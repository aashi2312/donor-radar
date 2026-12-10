const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/compatibility');

// GeoJSON point as a SUB-SCHEMA with default undefined.
// Why: a plain nested { type, coordinates } object makes Mongoose create an empty
// coordinates array, and MongoDB then rejects the 2dsphere index ("Can't extract geo keys").
const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: { type: [Number], required: true }, // [longitude, latitude]
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false }, // bcrypt hash, never returned by default
    phone: { type: String, trim: true },
    city: { type: String, trim: true, maxlength: 60 },
    bloodGroup: { type: String, enum: BLOOD_GROUPS },
    isAvailable: { type: Boolean, default: true },
    lastDonationDate: { type: Date },
    location: { type: pointSchema, default: undefined }, // approximate (rounded) area, not a home address
  },
  { timestamps: true }
);

// Required for $geoNear / $near queries.
userSchema.index({ location: '2dsphere' });
// Speeds up the "who can donate" filter.
userSchema.index({ bloodGroup: 1, isAvailable: 1 });

module.exports = mongoose.model('User', userSchema);
