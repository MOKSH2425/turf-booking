const Turf    = require('../models/Turf');
const Booking = require('../models/Booking');

// POST /api/payments/process — mock payment simulation
const processPayment = async (req, res) => {
  try {
    const { turfId, date, startTime, endTime, cardNumber, expiry, cvv } = req.body;

    // ── Basic card validation (mock) ──────────────────────────
    if (!cardNumber || !expiry || !cvv)
      return res.status(400).json({ message: 'Card details are required' });

    if (cardNumber.replace(/\s/g, '').length !== 16)
      return res.status(400).json({ message: 'Invalid card number' });

    if (!/^\d{2}\/\d{2}$/.test(expiry))
      return res.status(400).json({ message: 'Invalid expiry format (MM/YY)' });

    if (cvv.length < 3)
      return res.status(400).json({ message: 'Invalid CVV' });

    // ── Final slot check before charging ─────────────────────
    const conflict = await Booking.findOne({
      turf: turfId, date, startTime, status: 'confirmed'
    });
    if (conflict)
      return res.status(409).json({ message: 'Slot was just booked by someone else!' });

    const turf = await Turf.findById(turfId);
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    // ── Simulate payment delay ────────────────────────────────
    await new Promise(resolve => setTimeout(resolve, 1000));

    // ── Create confirmed booking ──────────────────────────────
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

    // ── Emit real-time slot update to all users on same page ──
    const io   = req.app.get('io');
    const room = `turf:${turfId}:${date}`;

    io.to(room).emit('slot_booked', {
      turfId,
      date,
      startTime,
      endTime,
      message: `Slot ${startTime}–${endTime} was just booked`
    });

    console.log(`📡 Emitted slot_booked to room: ${room}`);

    res.status(201).json({
      message:       '✅ Payment successful! Booking confirmed.',
      transactionId: `TXN-${Date.now()}`,
      booking:       populated
    });
  } catch (err) {
    if (err.code === 11000)
      return res.status(409).json({ message: 'Slot just got booked. Please select another.' });
    res.status(500).json({ message: err.message });
  }
};

module.exports = { processPayment };