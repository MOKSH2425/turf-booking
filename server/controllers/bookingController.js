const Booking = require('../models/Booking');
const Turf    = require('../models/Turf');

// POST /api/bookings — create a booking (called after payment)
const createBooking = async (req, res) => {
  try {
    const { turfId, date, startTime, endTime } = req.body;

    const turf = await Turf.findById(turfId);
    if (!turf || turf.status !== 'approved')
      return res.status(404).json({ message: 'Turf not found or not approved' });

    // ── Double-booking guard ──────────────────────────────────
    const conflict = await Booking.findOne({
      turf: turfId,
      date,
      startTime,
      status: 'confirmed'
    });
    if (conflict)
      return res.status(409).json({ message: 'This slot is already booked. Please choose another.' });

    const booking = await Booking.create({
      turf:          turfId,
      customer:      req.user._id,
      date,
      startTime,
      endTime,
      amount:        turf.pricePerHour,
      paymentStatus: 'paid',
      status:        'confirmed'
    });

    const populated = await booking.populate('turf', 'name location pricePerHour');
    res.status(201).json({ message: 'Booking confirmed!', booking: populated });
  } catch (err) {
    // MongoDB unique index violation (race condition safety net)
    if (err.code === 11000)
      return res.status(409).json({ message: 'Slot just got booked by someone else. Try another.' });
    res.status(500).json({ message: err.message });
  }
};

// POST /api/bookings/:id/cancel — cancel + refund logic
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('turf');

    if (!booking)
      return res.status(404).json({ message: 'Booking not found' });

    // Only the customer who booked can cancel
    if (booking.customer.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized to cancel this booking' });

    if (booking.status === 'cancelled')
      return res.status(400).json({ message: 'Booking is already cancelled' });

    // ── Refund Calculation ────────────────────────────────────
    const bookingDateTime = new Date(`${booking.date}T${booking.startTime}:00`);
    const now             = new Date();
    const hoursUntil      = (bookingDateTime - now) / (1000 * 60 * 60);

    const { percentage, hoursBefore } = booking.turf.refundPolicy;
    let refundAmount  = 0;
    let paymentStatus = 'refunded';

    if (hoursUntil <= 0) {
      // Booking time already passed
      refundAmount  = 0;
      paymentStatus = 'refunded';
    } else if (hoursUntil >= hoursBefore) {
      // Within policy window — full refund %
      refundAmount  = (booking.amount * percentage) / 100;
      paymentStatus = percentage === 100 ? 'refunded' : 'partially_refunded';
    } else {
      // Outside policy window — no refund
      refundAmount  = 0;
      paymentStatus = 'partially_refunded';
    }

    booking.status        = 'cancelled';
    booking.paymentStatus = paymentStatus;
    await booking.save();

    // ── Emit real-time slot release to room ───────────────────
    const io   = req.app.get('io');
    const room = `turf:${booking.turf._id}:${booking.date}`;

    io.to(room).emit('slot_released', {
      turfId:    booking.turf._id,
      date:      booking.date,
      startTime: booking.startTime,
      endTime:   booking.endTime,
      message:   `Slot ${booking.startTime}–${booking.endTime} is now available`
    });

    console.log(`📡 Emitted slot_released to room: ${room}`);

    res.json({
      message:      'Booking cancelled successfully',
      refundAmount,
      paymentStatus,
      policy:       `${percentage}% refund if cancelled ${hoursBefore}+ hours before`,
      hoursUntil:   Math.max(0, hoursUntil).toFixed(1)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createBooking, cancelBooking };