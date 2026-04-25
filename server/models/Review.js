const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  turf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Turf',
    required: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating:  { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true, maxlength: 500 },
}, { timestamps: true });

// One review per customer per turf
reviewSchema.index({ turf: 1, customer: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);