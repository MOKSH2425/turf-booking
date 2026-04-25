const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  turf:      { type: mongoose.Schema.Types.ObjectId, ref: 'Turf', required: true },
  customer:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date:      { type: String, required: true },   // "2025-07-15"
  startTime: { type: String, required: true },   // "14:00"
  endTime:   { type: String, required: true },   // "15:00"
  amount:    { type: Number, required: true },
  paymentStatus: {
    type: String,
    enum: ['paid', 'refunded', 'partially_refunded'],
    default: 'paid'
  },
  status: {
    type: String,
    enum: ['confirmed', 'cancelled'],
    default: 'confirmed'
  }
}, { timestamps: true });

// Compound index — prevents double booking at DB level
bookingSchema.index(
  { turf: 1, date: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' } }
);

module.exports = mongoose.model('Booking', bookingSchema);