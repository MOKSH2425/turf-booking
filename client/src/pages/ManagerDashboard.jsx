import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import { getManagerDashboard, resubmitTurf } from '../api/manager';
import { getManagerReviews } from '../api/manager';
import StarRating from '../components/StarRating';
import ReviewCard from '../components/ReviewCard';

const ManagerDashboard = () => {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [editForm, setEditForm] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(null);

  const fetchDashboard = async () => {
    try {
      const res = await getManagerDashboard();
      setData(res.data);

      const rev = await getManagerReviews();
      setReviews(rev.data.reviews);
      setAvgRating(rev.data.avgRating);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleResubmit = async (e) => {
    e.preventDefault();
    try {
      await resubmitTurf({
        name: editForm.name,
        location: editForm.location,
        pricePerHour: Number(editForm.pricePerHour),
        operatingHours: {
          open: editForm.openTime,
          close: editForm.closeTime
        },
        refundPolicy: {
          percentage: Number(editForm.refundPercentage),
          hoursBefore: Number(editForm.refundHours)
        }
      });

      setMsg('✅ Turf resubmitted for review!');
      setEditForm(null);
      fetchDashboard();
    } catch (err) {
      setMsg(
        '❌ ' + (err.response?.data?.message || 'Failed to resubmit')
      );
    }
  };

  const statusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      approved: 'bg-green-100 text-green-700 border-green-200',
      rejected: 'bg-red-100 text-red-700 border-red-200',
    };

    const icons = {
      pending: '⏳',
      approved: '✅',
      rejected: '❌'
    };

    return (
      <span
        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold border ${styles[status]}`}
      >
        {icons[status]} {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-400 animate-pulse">
        Loading dashboard...
      </p>
    </div>
  );

  const { turf, bookings, earnings } = data;

  // Pending state — waiting for approval
  if (turf.status === 'pending') return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">⏳</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Awaiting Approval
        </h2>
        <p className="text-gray-500">
          Your turf <strong>{turf.name}</strong> is under review by the admin.
          You'll get access to your dashboard once approved.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              {turf.name}
            </h2>
            <p className="text-gray-500 text-sm">
              📍 {turf.location}
            </p>
          </div>

          {statusBadge(turf.status)}
        </div>

        {msg && (
          <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-2 rounded-lg mb-4 text-sm">
            {msg}
          </div>
        )}

        {/* Rejected State */}
        {turf.status === 'rejected' && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 mb-6">
            <p className="text-red-700 font-semibold mb-1">
              Your turf was rejected
            </p>

            <p className="text-red-600 text-sm mb-3">
              Reason: {turf.rejectionReason || 'No reason provided'}
            </p>

            {!editForm ? (
              <button
                onClick={() =>
                  setEditForm({
                    name: turf.name,
                    location: turf.location,
                    pricePerHour: turf.pricePerHour,
                    openTime: turf.operatingHours.open,
                    closeTime: turf.operatingHours.close,
                    refundPercentage: turf.refundPolicy.percentage,
                    refundHours: turf.refundPolicy.hoursBefore
                  })
                }
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                ✏️ Edit & Resubmit
              </button>
            ) : (
              <form
                onSubmit={handleResubmit}
                className="space-y-3 mt-4"
              >
                {[
                  {
                    label: 'Turf Name',
                    key: 'name',
                    type: 'text'
                  },
                  {
                    label: 'Location',
                    key: 'location',
                    type: 'text'
                  },
                  {
                    label: 'Price/hr',
                    key: 'pricePerHour',
                    type: 'number'
                  },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {f.label}
                    </label>

                    <input
                      type={f.type}
                      value={editForm[f.key]}
                      onChange={e =>
                        setEditForm({
                          ...editForm,
                          [f.key]: e.target.value
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                    />
                  </div>
                ))}

                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                  >
                    Submit for Review
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditForm(null)}
                    className="border text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Stats */}
        {turf.status === 'approved' && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <StatCard
                icon="💰"
                label="Total Earnings"
                value={`₹${earnings}`}
                color="green"
              />

              <StatCard
                icon="📋"
                label="Total Bookings"
                value={bookings.length}
                color="blue"
              />

              <StatCard
                icon="✅"
                label="Confirmed"
                value={bookings.filter(
                  b => b.status === 'confirmed'
                ).length}
                color="green"
              />

              <StatCard
                icon="❌"
                label="Cancelled"
                value={bookings.filter(
                  b => b.status === 'cancelled'
                ).length}
                color="red"
              />
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6">
              {[
                { key: 'overview', label: '🏟️ Turf Info' },
                { key: 'bookings', label: '📋 Booking Ledger' },
                { key: 'reviews', label: `⭐ Reviews (${reviews.length})` },
              ].map(t => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    tab === t.key
                      ? 'bg-blue-600 text-white shadow'
                      : 'bg-white text-gray-600 border hover:bg-gray-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Turf Info Tab */}
            {tab === 'overview' && (
              <div className="bg-white rounded-xl border shadow-sm p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  {
                    label: 'Turf Name',
                    value: turf.name
                  },
                  {
                    label: 'Location',
                    value: turf.location
                  },
                  {
                    label: 'Price Per Hour',
                    value: `₹${turf.pricePerHour}`
                  },
                  {
                    label: 'Operating Hours',
                    value: `${turf.operatingHours.open} – ${turf.operatingHours.close}`
                  },
                  {
                    label: 'Refund Policy',
                    value: `${turf.refundPolicy.percentage}% if cancelled ${turf.refundPolicy.hoursBefore}+ hrs before`
                  },
                  {
                    label: 'Status',
                    value: turf.status.toUpperCase()
                  },
                ].map(item => (
                  <div key={item.label}>
                    <p className="text-xs text-gray-400 uppercase font-semibold">
                      {item.label}
                    </p>

                    <p className="text-gray-800 font-medium mt-0.5">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Booking Ledger Tab */}
            {tab === 'bookings' && (
              <div className="overflow-x-auto bg-white rounded-xl border shadow-sm">
                {bookings.length === 0 ? (
                  <div className="p-8 text-center text-gray-400">
                    No bookings yet.
                  </div>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                      <tr>
                        {[
                          'Customer',
                          'Email',
                          'Date',
                          'Slot',
                          'Amount',
                          'Payment',
                          'Status'
                        ].map(h => (
                          <th
                            key={h}
                            className="px-4 py-3 text-left"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {bookings.map(b => (
                        <tr
                          key={b._id}
                          className="hover:bg-gray-50"
                        >
                          <td className="px-4 py-3 font-medium text-gray-800">
                            {b.customer?.name}
                          </td>

                          <td className="px-4 py-3 text-gray-500">
                            {b.customer?.email}
                          </td>

                          <td className="px-4 py-3 text-gray-600">
                            {b.date}
                          </td>

                          <td className="px-4 py-3 text-gray-600">
                            {b.startTime}–{b.endTime}
                          </td>

                          <td className="px-4 py-3 text-gray-800 font-semibold">
                            ₹{b.amount}
                          </td>

                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                b.paymentStatus === 'paid'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-orange-100 text-orange-700'
                              }`}
                            >
                              {b.paymentStatus}
                            </span>
                          </td>

                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                b.status === 'confirmed'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Reviews Tab */}
            {tab === 'reviews' && (
              <div>
                {/* Average */}
                <div className="bg-white rounded-xl border shadow-sm p-5 mb-4 flex items-center gap-4">
                  <div className="text-4xl font-bold text-yellow-500">
                    {avgRating || '—'}
                  </div>

                  <div>
                    <StarRating
                      value={Math.round(avgRating || 0)}
                      readonly
                      size="md"
                    />

                    <p className="text-xs text-gray-400 mt-1">
                      {reviews.length} total review{reviews.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                {/* Review List */}
                <div className="space-y-3">
                  {reviews.length === 0 ? (
                    <div className="bg-white rounded-xl border p-8 text-center text-gray-400">
                      No reviews yet. Reviews appear here after customers submit them.
                    </div>
                  ) : reviews.map(review => (
                    <ReviewCard
                      key={review._id}
                      review={review}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ManagerDashboard;