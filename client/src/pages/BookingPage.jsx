import { useEffect, useState } from 'react'; 
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StarRating from '../components/StarRating';
import ReviewCard from '../components/ReviewCard';
import { useSocket } from '../context/SocketContext';
import {
  getTurfById,
  getAvailableSlots,
  processPayment,
  getTurfReviews,
  submitReview,
  getMyBookings
} from '../api/customer';

const BookingPage = () => {
  const { turfId } = useParams();
  const navigate = useNavigate();

  const [turf, setTurf] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Card form state
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '', name: '' });
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [successData, setSuccessData] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(null);
  const [totalReviews, setTotalReviews] = useState(0);
  const [hasBooked, setHasBooked] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: '' });
  const [reviewMsg, setReviewMsg] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);
  const [showReviews, setShowReviews] = useState(false);

  const socket = useSocket();

  const fetchReviews = async () => {
    try {
      const [revRes, bookRes] = await Promise.all([
        getTurfReviews(turfId),
        getMyBookings()
      ]);

      setReviews(revRes.data.reviews);
      setAvgRating(revRes.data.avgRating);
      setTotalReviews(revRes.data.total);

      // Check if this customer has a confirmed booking for this turf
      const booked = bookRes.data.some(
        b => b.turf?._id === turfId && b.status === 'confirmed'
      );
      setHasBooked(booked);

      // Check if already reviewed
      const reviewed = revRes.data.reviews.some(
        r => r.customer?._id === r.customer?._id
      );
      // We'll rely on backend 400 error for duplicate check
    } catch (err) {
      console.error(err);
    }
  };

  // Load turf details
  useEffect(() => {
    const fetchTurf = async () => {
      try {
        const res = await getTurfById(turfId);
        setTurf(res.data);
        await fetchReviews();
      } catch {
        setError('Turf not found.');
      } finally {
        setLoading(false);
      }
    };
    fetchTurf();
  }, [turfId]);

  // Load slots when date changes
  useEffect(() => {
    if (!selectedDate || !turfId) return;

    const fetchSlots = async () => {
      setLoadingSlots(true);
      setSelectedSlot(null);

      try {
        const res = await getAvailableSlots(turfId, selectedDate);
        setSlots(res.data.slots);
      } catch {
        setError('Failed to load slots.');
      } finally {
        setLoadingSlots(false);
      }
    };

    fetchSlots();
  }, [selectedDate, turfId]);

  // Join socket room when turf + date are both selected
  useEffect(() => {
    if (!socket || !turfId || !selectedDate) return;

    const room = { turfId, date: selectedDate };

    // Join the room for this turf + date combo
    socket.emit('join_turf_date', room);
    console.log(`📅 Joined room turf:${turfId}:${selectedDate}`);

    // Someone else booked a slot → mark it unavailable instantly
    socket.on('slot_booked', ({ startTime, endTime }) => {
      console.log(`🔴 Slot booked in real-time: ${startTime}`);
      setSlots(prev =>
        prev.map(slot =>
          slot.startTime === startTime
            ? { ...slot, available: false }
            : slot
        )
      );
      // If this customer had that slot selected → deselect it
      setSelectedSlot(prev =>
        prev?.startTime === startTime ? null : prev
      );
    });

    // Someone cancelled → slot opens up instantly
    socket.on('slot_released', ({ startTime }) => {
      console.log(`🟢 Slot released in real-time: ${startTime}`);
      setSlots(prev =>
        prev.map(slot =>
          slot.startTime === startTime
            ? { ...slot, available: true }
            : slot
        )
      );
    });

    // Cleanup — leave room when date changes or component unmounts
    return () => {
      socket.emit('leave_turf_date', room);
      socket.off('slot_booked');
      socket.off('slot_released');
      console.log(`🚪 Left room turf:${turfId}:${selectedDate}`);
    };
  }, [socket, turfId, selectedDate]);

  // Format card number with spaces
  const formatCardNumber = (val) => {
    return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  };

  // Format expiry MM/YY
  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return digits.slice(0, 2) + '/' + digits.slice(2);
    return digits;
  };

  const handleCardChange = (e) => {
    const { name, value } = e.target;

    if (name === 'number') {
      return setCard({
        ...card,
        number: formatCardNumber(value)
      });
    }

    if (name === 'expiry') {
      return setCard({
        ...card,
        expiry: formatExpiry(value)
      });
    }

    if (name === 'cvv') {
      return setCard({
        ...card,
        cvv: value.replace(/\D/g, '').slice(0, 4)
      });
    }

    setCard({
      ...card,
      [name]: value
    });
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    setPaymentError('');
    setPaying(true);

    try {
      const res = await processPayment({
        turfId,
        date: selectedDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        cardNumber: card.number,
        expiry: card.expiry,
        cvv: card.cvv,
      });

      setSuccessData(res.data);
      setShowPayment(false);
    } catch (err) {
      setPaymentError(
        err.response?.data?.message || 'Payment failed. Try again.'
      );
    } finally {
      setPaying(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();

    if (reviewForm.rating === 0)
      return setReviewMsg('Please select a star rating.');

    setSubmittingRev(true);
    setReviewMsg('');

    try {
      await submitReview({
        turfId,
        ...reviewForm
      });

      setReviewMsg('✅ Review submitted! Thank you.');
      setHasReviewed(true);
      setReviewForm({
        rating: 0,
        comment: ''
      });

      fetchReviews();
    } catch (err) {
      setReviewMsg(
        '❌ ' +
        (err.response?.data?.message || 'Failed to submit review.')
      );
    } finally {
      setSubmittingRev(false);
    }
  };

  // Today's date for min date picker
  const today = new Date().toISOString().split('T')[0];

  // ── Loading / Error states ─────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400 animate-pulse">
          Loading turf details...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  // ── Success Screen ─────────────────────────────────────────
  if (successData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <div className="max-w-md mx-auto px-4 py-20 text-center">
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <div className="text-6xl mb-4">🎉</div>

            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              Booking Confirmed!
            </h2>

            <p className="text-gray-500 text-sm mb-6">
              Your slot is locked in. See you on the turf!
            </p>

            <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-left space-y-2 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Turf</span>
                <span className="font-semibold text-gray-800">
                  {successData.booking.turf?.name}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Date</span>
                <span className="font-semibold text-gray-800">
                  {successData.booking.date}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Slot</span>
                <span className="font-semibold text-gray-800">
                  {successData.booking.startTime} – {successData.booking.endTime}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Amount Paid</span>
                <span className="font-bold text-green-600">
                  ₹{successData.booking.amount}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Transaction ID</span>
                <span className="text-xs font-mono text-gray-400">
                  {successData.transactionId}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => navigate('/customer')}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-xl font-medium transition"
              >
                My Bookings
              </button>

              <button
                onClick={() => {
                  setSuccessData(null);
                  setSelectedSlot(null);
                  setSelectedDate('');
                }}
                className="flex-1 border text-gray-600 py-2.5 rounded-xl font-medium hover:bg-gray-50 transition"
              >
                Book Another
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Main Booking Page ──────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 py-8">

        {/* Back button */}
        <button
          onClick={() => navigate('/customer')}
          className="text-sm text-gray-500 hover:text-gray-700 mb-6 flex items-center gap-1"
        >
          ← Back to Turfs
        </button>

        {/* Turf Header */}
        <div className="bg-white rounded-2xl border shadow-sm p-6 mb-6">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                {turf.name}
              </h2>

              <p className="text-gray-500 text-sm mt-1">
                📍 {turf.location}
              </p>

              <p className="text-gray-500 text-sm">
                🕐 {turf.operatingHours.open} – {turf.operatingHours.close}
              </p>

              <p className="text-gray-500 text-sm">
                🔄 Refund: {turf.refundPolicy.percentage}% if cancelled {turf.refundPolicy.hoursBefore}+ hrs before
              </p>
            </div>

            <div className="text-right">
              <p className="text-3xl font-bold text-green-600">
                ₹{turf.pricePerHour}
              </p>

              <p className="text-xs text-gray-400">
                per hour
              </p>
            </div>
          </div>
        </div>

        {/* Date Picker */}
        <div className="bg-white rounded-2xl border shadow-sm p-6 mb-6">
          <h3 className="font-semibold text-gray-800 mb-4">
            📅 Select a Date
          </h3>

          <input
            type="date"
            min={today}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 w-full md:w-auto"
          />
        </div>

        {/* Slot Picker */}
        {selectedDate && (
          <div className="bg-white rounded-2xl border shadow-sm p-6 mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-800">🕐 Available Slots</h3>
              {socket?.connected && (
                <span className="flex items-center gap-1.5 text-xs text-green-600 font-medium">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse inline-block"></span>
                  Live
                </span>
              )}
            </div>

            <p className="text-xs text-gray-400 mb-4">
              Green = available | Gray = booked | Blue outline = selected
            </p>

            {loadingSlots ? (
              <p className="text-gray-400 text-sm animate-pulse">
                Checking availability...
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {slots.map((slot) => {
                  const isSelected =
                    selectedSlot?.startTime === slot.startTime;

                  return (
                    <button
                      key={slot.startTime}
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot)}
                      className={`
                        py-2.5 px-2 rounded-xl text-xs font-semibold border-2 transition
                        ${
                          !slot.available
                            ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed line-through'
                            : isSelected
                            ? 'bg-green-600 text-white border-green-600 shadow-md scale-105'
                            : 'bg-green-50 text-green-700 border-green-200 hover:border-green-500 hover:shadow-sm'
                        }
                      `}
                    >
                      {slot.startTime}

                      <span
                        className="block text-gray-400 font-normal"
                        style={{ fontSize: '10px' }}
                      >
                        {slot.available ? '– ' + slot.endTime : 'Booked'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Booking Summary + Pay Button */}
        {selectedSlot && (
          <div className="bg-white rounded-2xl border shadow-sm p-6">
            <h3 className="font-semibold text-gray-800 mb-4">
              🧾 Booking Summary
            </h3>

            <div className="space-y-2 mb-6">
              {[
                { label: 'Turf', value: turf.name },
                { label: 'Date', value: selectedDate },
                {
                  label: 'Slot',
                  value: `${selectedSlot.startTime} – ${selectedSlot.endTime}`
                },
                { label: 'Duration', value: '1 hour' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex justify-between text-sm"
                >
                  <span className="text-gray-500">
                    {item.label}
                  </span>

                  <span className="font-medium text-gray-800">
                    {item.value}
                  </span>
                </div>
              ))}

              <div className="border-t pt-2 flex justify-between text-sm font-bold">
                <span className="text-gray-700">
                  Total
                </span>

                <span className="text-green-600 text-lg">
                  ₹{turf.pricePerHour}
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowPayment(true)}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl transition text-sm"
            >
              💳 Proceed to Payment
            </button>
          </div>
        )}

        {/* ── Reviews Section ──────────────────────────────── */}
        <div className="bg-white rounded-2xl border shadow-sm p-6 mt-6">

          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-800">⭐ Reviews</h3>

              <div className="flex items-center gap-2 mt-1">
                {avgRating ? (
                  <>
                    <StarRating
                      value={Math.round(avgRating)}
                      readonly
                      size="sm"
                    />

                    <span className="text-sm font-bold text-yellow-500">
                      {avgRating}
                    </span>

                    <span className="text-xs text-gray-400">
                      ({totalReviews} review{totalReviews !== 1 ? 's' : ''})
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-gray-400">
                    No reviews yet. Be the first!
                  </span>
                )}
              </div>
            </div>

            {totalReviews > 0 && (
              <button
                onClick={() => setShowReviews(!showReviews)}
                className="text-sm text-green-600 underline"
              >
                {showReviews ? 'Hide' : 'Show all'}
              </button>
            )}
          </div>

          {/* Write a Review */}
          {hasBooked && !hasReviewed && (
            <div className="border border-green-100 bg-green-50 rounded-xl p-4 mb-4">
              <p className="text-sm font-semibold text-green-700 mb-3">
                ✍️ Write a Review
              </p>

              <form
                onSubmit={handleReviewSubmit}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Your Rating
                  </label>

                  <StarRating
                    value={reviewForm.rating}
                    onChange={(val) =>
                      setReviewForm({
                        ...reviewForm,
                        rating: val
                      })
                    }
                    size="lg"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Your Review
                  </label>

                  <textarea
                    rows={3}
                    placeholder="Share your experience at this turf..."
                    value={reviewForm.comment}
                    onChange={(e) =>
                      setReviewForm({
                        ...reviewForm,
                        comment: e.target.value
                      })
                    }
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>

                {reviewMsg && (
                  <p
                    className={`text-xs ${
                      reviewMsg.startsWith('✅')
                        ? 'text-green-600'
                        : 'text-red-500'
                    }`}
                  >
                    {reviewMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingRev}
                  className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-60 transition"
                >
                  {submittingRev ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          )}

          {/* Already reviewed message */}
          {reviewMsg.startsWith('✅') && (
            <div className="bg-green-50 border border-green-200 text-green-600 rounded-lg p-3 text-sm mb-4">
              {reviewMsg}
            </div>
          )}

          {/* Reviews List */}
          {showReviews && (
            <div className="space-y-3 mt-2">
              {reviews.map((review) => (
                <ReviewCard
                  key={review._id}
                  review={review}
                />
              ))}
            </div>
          )}

          {/* Preview — latest review even when collapsed */}
          {!showReviews && reviews.length > 0 && (
            <ReviewCard review={reviews[0]} />
          )}
        </div>
      </div>

      {/* ── Payment Modal ──────────────────────────────────── */}
      {showPayment && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">

            {/* Modal Header */}
            <div className="bg-gradient-to-r from-green-600 to-emerald-500 p-5 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-80">
                    Paying for
                  </p>

                  <h3 className="font-bold text-lg">
                    {turf.name}
                  </h3>

                  <p className="text-xs opacity-70">
                    {selectedDate} | {selectedSlot.startTime} – {selectedSlot.endTime}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-bold">
                    ₹{turf.pricePerHour}
                  </p>
                </div>
              </div>
            </div>

            {/* Card Form */}
            <form
              onSubmit={handlePayment}
              className="p-6 space-y-4"
            >

              {paymentError && (
                <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg p-3 text-sm">
                  {paymentError}
                </div>
              )}

              {/* Mock card visual */}
              <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-4 text-white mb-2">
                <p className="text-xs opacity-50 mb-3">
                  CARD NUMBER
                </p>

                <p className="text-lg font-mono tracking-widest mb-4">
                  {card.number || '•••• •••• •••• ••••'}
                </p>

                <div className="flex justify-between text-xs">
                  <div>
                    <p className="opacity-50">
                      CARDHOLDER
                    </p>

                    <p className="font-semibold uppercase">
                      {card.name || 'YOUR NAME'}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="opacity-50">
                      EXPIRES
                    </p>

                    <p className="font-semibold">
                      {card.expiry || 'MM/YY'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Cardholder Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                  Cardholder Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={card.name}
                  onChange={handleCardChange}
                  placeholder="John Doe"
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>

              {/* Card Number */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                  Card Number
                </label>

                <input
                  type="text"
                  name="number"
                  value={card.number}
                  onChange={handleCardChange}
                  placeholder="4111 1111 1111 1111"
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>

              {/* Expiry + CVV */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                    Expiry
                  </label>

                  <input
                    type="text"
                    name="expiry"
                    value={card.expiry}
                    onChange={handleCardChange}
                    placeholder="MM/YY"
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                    CVV
                  </label>

                  <input
                    type="password"
                    name="cvv"
                    value={card.cvv}
                    onChange={handleCardChange}
                    placeholder="•••"
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
              </div>

              {/* Disclaimer */}
              <p className="text-xs text-gray-400 text-center">
                🔒 This is a simulated payment. No real charges will be made.
              </p>

              {/* Buttons */}
              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={paying}
                  className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition text-sm"
                >
                  {paying
                    ? '⏳ Processing...'
                    : `Pay ₹${turf.pricePerHour}`}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPayment(false);
                    setPaymentError('');
                  }}
                  className="flex-1 border text-gray-600 py-3 rounded-xl text-sm hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingPage;