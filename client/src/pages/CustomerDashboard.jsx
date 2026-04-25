import { useEffect, useState, useMemo } from 'react';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import SearchFilter from '../components/SearchFilter';
import StarRating from '../components/StarRating';
import { getApprovedTurfs, getMyBookings, cancelBooking } from '../api/customer';

const CustomerDashboard = ({ onSelectTurf }) => {
  const [turfs, setTurfs] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('turfs');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [cancelModal, setCancelModal] = useState({ open: false, bookingId: null });
  const [cancelResult, setCancelResult] = useState(null);

  // ── Search & Filter State ──────────────────────────────────
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [cityFilter, setCityFilter] = useState('');
  const [turfRatings, setTurfRatings] = useState({});

  const fetchAll = async () => {
    try {
      const [t, b] = await Promise.all([getApprovedTurfs(), getMyBookings()]);
      setTurfs(t.data);
      setBookings(b.data);

      // Fetch ratings for all turfs in parallel
      const ratingResults = await Promise.all(
        t.data.map(turf =>
          import('../api/customer').then(api => api.getTurfReviews(turf._id))
        )
      );

      const ratingsMap = {};
      t.data.forEach((turf, i) => {
        ratingsMap[turf._id] = {
          avg: ratingResults[i].data.avgRating,
          total: ratingResults[i].data.total
        };
      });

      setTurfRatings(ratingsMap);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  // ── Extract unique cities from turf locations ──────────────
  const cities = useMemo(() => {
    const all = turfs.map(t => t.location.split(',')[0].trim());
    return [...new Set(all)].sort();
  }, [turfs]);

  // ── Filtered + Sorted Turfs (computed, no API call) ────────
  const filteredTurfs = useMemo(() => {
    let result = [...turfs];

    // Search — matches name or full location
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(t =>
        t.name.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q)
      );
    }

    // City filter
    if (cityFilter) {
      result = result.filter(t =>
        t.location.toLowerCase().startsWith(cityFilter.toLowerCase())
      );
    }

    // Sort
    if (sortBy === 'price_asc') result.sort((a, b) => a.pricePerHour - b.pricePerHour);
    if (sortBy === 'price_desc') result.sort((a, b) => b.pricePerHour - a.pricePerHour);
    if (sortBy === 'name_asc') result.sort((a, b) => a.name.localeCompare(b.name));

    return result;
  }, [turfs, search, sortBy, cityFilter]);

  const handleCancel = async () => {
    try {
      const res = await cancelBooking(cancelModal.bookingId);
      setCancelResult(res.data);
      setCancelModal({ open: false, bookingId: null });
      fetchAll();
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.message || 'Cancellation failed'));
      setCancelModal({ open: false, bookingId: null });
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-400 animate-pulse">Loading...</p>
    </div>
  );

  const confirmed = bookings.filter(b => b.status === 'confirmed');
  const spent = bookings
    .filter(b => b.paymentStatus === 'paid' && b.status === 'confirmed')
    .reduce((s, b) => s + b.amount, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">

        <h2 className="text-2xl font-bold text-gray-800 mb-6">Welcome back! 🏃</h2>

        {msg && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-2 rounded-lg mb-4 text-sm">
            {msg}
          </div>
        )}

        {/* Cancel result banner */}
        {cancelResult && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
            <p className="font-semibold text-green-700">Booking Cancelled</p>
            <p className="text-sm text-green-600">
              Refund: ₹{cancelResult.refundAmount.toFixed(2)} ({cancelResult.paymentStatus})
            </p>
            <p className="text-xs text-gray-400 mt-1">Policy: {cancelResult.policy}</p>
            <button
              onClick={() => setCancelResult(null)}
              className="text-xs text-green-600 underline mt-1"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard icon="🏟️" label="Available Turfs" value={turfs.length} color="blue" />
          <StatCard icon="📋" label="My Bookings" value={bookings.length} color="purple" />
          <StatCard icon="✅" label="Confirmed" value={confirmed.length} color="green" />
          <StatCard icon="💰" label="Total Spent" value={`₹${spent}`} color="yellow" />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { key: 'turfs', label: `🏟️ Browse Turfs (${turfs.length})` },
            { key: 'bookings', label: `📋 My Bookings (${bookings.length})` },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                tab === t.key
                  ? 'bg-green-600 text-white shadow'
                  : 'bg-white text-gray-600 border hover:bg-gray-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Browse Turfs Tab ─────────────────────────────── */}
        {tab === 'turfs' && (
          <>
            {/* Search & Filter Bar */}
            <SearchFilter
              search={search}
              setSearch={setSearch}
              sortBy={sortBy}
              setSortBy={setSortBy}
              cities={cities}
              cityFilter={cityFilter}
              setCityFilter={setCityFilter}
              total={filteredTurfs.length}
            />

            {/* Turf Cards */}
            {filteredTurfs.length === 0 ? (
              <div className="bg-white rounded-xl border p-12 text-center">
                <div className="text-5xl mb-3">🔍</div>
                <p className="text-gray-500 font-medium">No turfs match your search</p>
                <p className="text-gray-400 text-sm mt-1">
                  Try a different name, location, or clear filters
                </p>
                <button
                  onClick={() => {
                    setSearch('');
                    setCityFilter('');
                    setSortBy('default');
                  }}
                  className="mt-4 text-green-600 text-sm underline"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredTurfs.map(turf => (
                  <div
                    key={turf._id}
                    className="bg-white border rounded-xl p-5 shadow-sm hover:shadow-md transition cursor-pointer group"
                    onClick={() => onSelectTurf(turf._id)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-bold text-gray-800 group-hover:text-green-600 transition">
                          {turf.name}
                        </h3>
                        <p className="text-xs text-gray-400 mt-0.5">
                          by {turf.manager?.name}
                        </p>
                      </div>

                      <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                        OPEN
                      </span>
                    </div>

                    <div className="space-y-1 text-sm text-gray-500">
                      <p>📍 {turf.location}</p>
                      <p>🕐 {turf.operatingHours.open} – {turf.operatingHours.close}</p>
                      <p>
                        🔄 Refund: {turf.refundPolicy.percentage}% if {turf.refundPolicy.hoursBefore}hrs before
                      </p>
                    </div>

                    {/* Highlight matching search text */}
                    {search && (
                      <div className="mt-2">
                        <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                          matches "{search}"
                        </span>
                      </div>
                    )}

                    {/* Rating */}
                    <div className="flex items-center gap-1 mt-2">
                      {turfRatings[turf._id]?.avg ? (
                        <>
                          <StarRating
                            value={Math.round(turfRatings[turf._id].avg)}
                            readonly
                            size="sm"
                          />
                          <span className="text-xs font-bold text-yellow-500">
                            {turfRatings[turf._id].avg}
                          </span>
                          <span className="text-xs text-gray-400">
                            ({turfRatings[turf._id].total})
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-gray-400">
                          No ratings yet
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-lg font-bold text-green-600">
                        ₹{turf.pricePerHour}
                        <span className="text-xs font-normal text-gray-400">/hr</span>
                      </span>

                      <button className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1.5 rounded-lg transition">
                        Book Now →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── My Bookings Tab ──────────────────────────────── */}
        {tab === 'bookings' && (
          <div className="space-y-4">
            {bookings.length === 0 ? (
              <div className="bg-white rounded-xl border p-8 text-center text-gray-400">
                No bookings yet. Browse turfs and book a slot!
              </div>
            ) : bookings.map(b => (
              <div
                key={b._id}
                className="bg-white border rounded-xl p-5 shadow-sm flex items-start justify-between flex-wrap gap-4"
              >
                <div>
                  <h3 className="font-bold text-gray-800">{b.turf?.name}</h3>
                  <p className="text-sm text-gray-500">📍 {b.turf?.location}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    📅 {b.date} &nbsp;|&nbsp; 🕐 {b.startTime} – {b.endTime}
                  </p>
                  <p className="text-sm font-semibold text-gray-800 mt-1">
                    ₹{b.amount}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="flex gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        b.status === 'confirmed'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {b.status}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        b.paymentStatus === 'paid'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {b.paymentStatus}
                    </span>
                  </div>

                  {b.status === 'confirmed' && (
                    <button
                      onClick={() =>
                        setCancelModal({
                          open: true,
                          bookingId: b._id
                        })
                      }
                      className="text-xs text-red-500 hover:text-red-700 underline"
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cancel Modal */}
      {cancelModal.open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <div className="text-3xl mb-3 text-center">⚠️</div>

            <h3 className="text-lg font-bold text-gray-800 text-center mb-2">
              Cancel Booking?
            </h3>

            <p className="text-sm text-gray-500 text-center mb-6">
              Refund will be calculated based on the turf's cancellation policy.
            </p>

            <div className="flex gap-3">
              <button
                onClick={handleCancel}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg text-sm font-medium"
              >
                Yes, Cancel
              </button>

              <button
                onClick={() =>
                  setCancelModal({
                    open: false,
                    bookingId: null
                  })
                }
                className="flex-1 border text-gray-600 py-2 rounded-lg text-sm hover:bg-gray-50"
              >
                Keep It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;