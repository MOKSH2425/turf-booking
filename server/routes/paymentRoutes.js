const express = require('express');
const router  = express.Router();
const { protect, roleGuard } = require('../middleware/authMiddleware');
const { processPayment } = require('../controllers/paymentController');

router.use(protect, roleGuard('customer'));

router.post('/process', processPayment);

module.exports = router;