const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/compatibility');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: { type: [Number], required: true }, // [longitude, latitude]
  },
  { _id: false }
);

const responseSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['accepted', 'declined'], required: true },
    respondedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const requestSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    units: { type: Number, required: true, min: 1, max: 10 },
    hospital: { type: String, required: true, trim: true, maxlength: 120 },
    city: { type: String, trim: true, maxlength: 60 },
    note: { type: String, trim: true, maxlength: 300 },
    // Contact details. Shown to donors only as the privacy rules in serializers.js allow.
    patientName: { type: String, trim: true, maxlength: 80 },
    contactPhone: { type: String, trim: true, maxlength: 20 },
    address: { type: String, trim: true, maxlength: 200 }, // hospital ward / street address
    urgency: { type: String, enum: ['critical', 'urgent', 'planned'], required: true },
    neededBy: { type: Date, required: true },
    status: { type: String, enum: ['open', 'fulfilled', 'expired', 'cancelled'], default: 'open' },
    location: { type: pointSchema, required: true }, // hospital area
    responses: { type: [responseSchema], default: [] },
  },
  { timestamps: true }
);

requestSchema.index({ location: '2dsphere' });
requestSchema.index({ status: 1, neededBy: 1 });

module.exports = mongoose.model('Request', requestSchema);
