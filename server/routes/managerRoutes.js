const express = require('express');
const router = express.Router();
const { protect, roleGuard } = require('../middleware/authMiddleware');
const { getDashboard, resubmitTurf, getBookings } = require('../controllers/managerController');

// All manager routes are protected + manager-only
router.use(protect, roleGuard('manager'));

router.get('/dashboard', getDashboard);
router.put('/turf',      resubmitTurf);
router.get('/bookings',  getBookings);

module.exports = router;