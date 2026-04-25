const express = require('express');
const router  = express.Router();
const { protect, roleGuard } = require('../middleware/authMiddleware');
const { createBooking, cancelBooking } = require('../controllers/bookingController');

router.use(protect, roleGuard('customer'));

router.post('/',           createBooking);
router.post('/:id/cancel', cancelBooking);

module.exports = router;