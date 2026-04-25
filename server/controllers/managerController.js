const Turf = require('../models/Turf');
const Booking = require('../models/Booking');

// GET /api/manager/dashboard
const getDashboard = async (req, res) => {
  try {
    const turf = await Turf.findOne({ manager: req.user._id });
    if (!turf) return res.status(404).json({ message: 'No turf found for this manager' });

    const bookings = await Booking.find({ turf: turf._id })
      .populate('customer', 'name email')
      .sort({ date: -1, startTime: 1 });

    // Total earnings from confirmed+paid bookings
    const earnings = bookings
      .filter(b => b.status === 'confirmed' && b.paymentStatus === 'paid')
      .reduce((sum, b) => sum + b.amount, 0);

    res.json({ turf, bookings, earnings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/manager/turf — resubmit after rejection
const resubmitTurf = async (req, res) => {
  try {
    const turf = await Turf.findOne({ manager: req.user._id });
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    if (turf.status !== 'rejected')
      return res.status(400).json({ message: 'Only rejected turfs can be resubmitted' });

    const { name, location, pricePerHour, operatingHours, refundPolicy } = req.body;

    turf.name            = name            || turf.name;
    turf.location        = location        || turf.location;
    turf.pricePerHour    = pricePerHour    || turf.pricePerHour;
    turf.operatingHours  = operatingHours  || turf.operatingHours;
    turf.refundPolicy    = refundPolicy    || turf.refundPolicy;
    turf.status          = 'pending';
    turf.rejectionReason = '';

    await turf.save();
    res.json({ message: 'Turf resubmitted for review', turf });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/manager/bookings
const getBookings = async (req, res) => {
  try {
    const turf = await Turf.findOne({ manager: req.user._id });
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    const bookings = await Booking.find({ turf: turf._id })
      .populate('customer', 'name email')
      .sort({ date: -1, startTime: 1 });

    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getDashboard, resubmitTurf, getBookings };