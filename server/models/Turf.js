const mongoose = require('mongoose');

const turfSchema = new mongoose.Schema({
  manager: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true   // enforces 1 manager = 1 turf
  },
  name:          { type: String, required: true, trim: true },
  location:      { type: String, required: true },
  pricePerHour:  { type: Number, required: true },
  operatingHours: {
    open:  { type: String, required: true },  // e.g. "06:00"
    close: { type: String, required: true }   // e.g. "22:00"
  },
  refundPolicy: {
    percentage:  { type: Number, required: true, min: 0, max: 100 },
    hoursBefore: { type: Number, required: true }
  },
  status:          { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  rejectionReason: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Turf', turfSchema);