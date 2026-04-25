const Turf = require('../models/Turf');
const Booking = require('../models/Booking');

// GET /api/customer/turfs — all approved turfs
const getApprovedTurfs = async (req, res) => {
  try {
    const turfs = await Turf.find({ status: 'approved' })
      .populate('manager', 'name email')
      .sort({ createdAt: -1 });
    res.json(turfs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/customer/turfs/:id — single turf detail
const getTurfById = async (req, res) => {
  try {
    const turf = await Turf.findById(req.params.id)
      .populate('manager', 'name email');
    if (!turf || turf.status !== 'approved')
      return res.status(404).json({ message: 'Turf not found or not approved' });
    res.json(turf);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/customer/turfs/:id/slots?date=2025-07-15
const getAvailableSlots = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date)
      return res.status(400).json({ message: 'Date is required' });

    const turf = await Turf.findById(req.params.id);
    if (!turf || turf.status !== 'approved')
      return res.status(404).json({ message: 'Turf not found' });

    // Generate all 1-hour slots from open to close
    const allSlots = generateSlots(turf.operatingHours.open, turf.operatingHours.close);

    // Fetch already booked (confirmed) slots for this date
    const bookedSlots = await Booking.find({
      turf: turf._id,
      date,
      status: 'confirmed'
    }).select('startTime endTime');

    const bookedStartTimes = bookedSlots.map(b => b.startTime);

    // Mark each slot as available or booked
    const slots = allSlots.map(slot => ({
      startTime: slot.start,
      endTime:   slot.end,
      available: !bookedStartTimes.includes(slot.start)
    }));

    res.json({ date, turf: turf.name, pricePerHour: turf.pricePerHour, slots });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/customer/bookings — customer's own bookings
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate('turf', 'name location pricePerHour')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── Slot Generator Helper ──────────────────────────────────────
// Converts "06:00" → 6, generates slots until close time
const generateSlots = (open, close) => {
  const slots = [];
  let [startH] = open.split(':').map(Number);
  const [closeH] = close.split(':').map(Number);

  while (startH < closeH) {
    const endH = startH + 1;
    slots.push({
      start: `${String(startH).padStart(2, '0')}:00`,
      end:   `${String(endH).padStart(2, '0')}:00`
    });
    startH++;
  }
  return slots;
};

module.exports = { getApprovedTurfs, getTurfById, getAvailableSlots, getMyBookings };