const Review  = require('../models/Review');
const Booking = require('../models/Booking');
const Turf    = require('../models/Turf');

// GET /api/reviews/turf/:turfId — all reviews for a turf
const getTurfReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ turf: req.params.turfId })
      .populate('customer', 'name')
      .sort({ createdAt: -1 });

    // Calculate average rating
    const avgRating = reviews.length
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

    res.json({ reviews, avgRating, total: reviews.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/reviews — submit a review
const createReview = async (req, res) => {
  try {
    const { turfId, rating, comment } = req.body;

    // Must have a confirmed booking for this turf
    const hasBooking = await Booking.findOne({
      turf:     turfId,
      customer: req.user._id,
      status:   'confirmed'
    });
    if (!hasBooking)
      return res.status(403).json({ message: 'You can only review turfs you have booked.' });

    // Check already reviewed
    const existing = await Review.findOne({ turf: turfId, customer: req.user._id });
    if (existing)
      return res.status(400).json({ message: 'You have already reviewed this turf.' });

    const review = await Review.create({
      turf:     turfId,
      customer: req.user._id,
      rating,
      comment
    });

    const populated = await review.populate('customer', 'name');
    res.status(201).json({ message: 'Review submitted!', review: populated });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ message: 'You have already reviewed this turf.' });
    res.status(500).json({ message: err.message });
  }
};

// GET /api/reviews/my — check which turfs current customer has reviewed
const getMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ customer: req.user._id })
      .populate('turf', 'name location');
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/reviews/manager — all reviews for manager's turf
const getManagerReviews = async (req, res) => {
  try {
    const turf = await Turf.findOne({ manager: req.user._id });
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    const reviews = await Review.find({ turf: turf._id })
      .populate('customer', 'name')
      .sort({ createdAt: -1 });

    const avgRating = reviews.length
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

    res.json({ reviews, avgRating, total: reviews.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getTurfReviews, createReview, getMyReviews, getManagerReviews };