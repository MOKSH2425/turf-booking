const express = require('express');
const router  = express.Router();
const { protect, roleGuard } = require('../middleware/authMiddleware');
const {
  getTurfReviews, createReview, getMyReviews, getManagerReviews
} = require('../controllers/reviewController');

// Public-ish — any logged in user can read reviews
router.get('/turf/:turfId', protect, getTurfReviews);

// Customer only
router.post('/',    protect, roleGuard('customer'), createReview);
router.get('/my',   protect, roleGuard('customer'), getMyReviews);

// Manager only
router.get('/manager', protect, roleGuard('manager'), getManagerReviews);

module.exports = router;