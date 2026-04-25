const express = require('express');
const router  = express.Router();
const { protect, roleGuard } = require('../middleware/authMiddleware');
const { getApprovedTurfs, getTurfById, getAvailableSlots, getMyBookings }
  = require('../controllers/customerController');

router.use(protect, roleGuard('customer'));

router.get('/turfs',                getApprovedTurfs);
router.get('/turfs/:id',            getTurfById);
router.get('/turfs/:id/slots',      getAvailableSlots);
router.get('/bookings',             getMyBookings);

module.exports = router;