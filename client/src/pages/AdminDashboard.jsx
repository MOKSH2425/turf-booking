import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import {
  getAdminDashboard, getPendingTurfs,
  getAllTurfs, getAllManagers,
  approveTurf, rejectTurf
} from '../api/admin';

const AdminDashboard = () => {
  const [stats,    setStats]    = useState(null);
  const [pending,  setPending]  = useState([]);
  const [allTurfs, setAllTurfs] = useState([]);
  const [managers, setManagers] = useState([]);
  const [tab,      setTab]      = useState('pending');
  const [rejectModal, setRejectModal] = useState({ open: false, turfId: null, reason: '' });
  const [loading,  setLoading]  = useState(true);
  const [msg,      setMsg]      = useState('');

  const fetchAll = async () => {
    try {
      const [s, p, t, m] = await Promise.all([
        getAdminDashboard(), getPendingTurfs(), getAllTurfs(), getAllManagers()
      ]);
      setStats(s.data);
      setPending(p.data);
      setAllTurfs(t.data);
      setManagers(m.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleApprove = async (id) => {
    try {
      await approveTurf(id);
      setMsg('✅ Turf approved!');
      fetchAll();
    } catch (err) { setMsg('❌ Failed to approve'); }
  };

  const handleReject = async () => {
    try {
      await rejectTurf(rejectModal.turfId, rejectModal.reason);
      setMsg('Turf rejected.');
      setRejectModal({ open: false, turfId: null, reason: '' });
      fetchAll();
    } catch (err) { setMsg('❌ Failed to reject'); }
  };

  const statusBadge = (status) => {
    const styles = {
      pending:  'bg-yellow-100 text-yellow-700',
      approved: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${styles[status]}`}>
        {status.toUpperCase()}
      </span>
    );
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-400 animate-pulse">Loading dashboard...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Platform Overview</h2>

        {/* Flash message */}
        {msg && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg mb-4 text-sm">
            {msg}
          </div>
        )}

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <StatCard icon="🏟️" label="Total Turfs"     value={stats.totalTurfs}     color="blue"   />
            <StatCard icon="⏳" label="Pending Turfs"   value={stats.pendingTurfs}   color="yellow" />
            <StatCard icon="🧑‍💼" label="Managers"       value={stats.totalManagers}  color="purple" />
            <StatCard icon="🏃" label="Customers"       value={stats.totalCustomers} color="green"  />
            <StatCard icon="📋" label="Total Bookings"  value={stats.totalBookings}  color="green"  />
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { key: 'pending',  label: `⏳ Pending (${pending.length})` },
            { key: 'turfs',    label: `🏟️ All Turfs` },
            { key: 'managers', label: `🧑‍💼 Managers` },
          ].map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                tab === t.key
                  ? 'bg-purple-600 text-white shadow'
                  : 'bg-white text-gray-600 border hover:bg-gray-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Pending Turfs Tab */}
        {tab === 'pending' && (
          <div className="space-y-4">
            {pending.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-gray-400 border">
                🎉 No pending turfs — all clear!
              </div>
            ) : pending.map(turf => (
              <div key={turf._id} className="bg-white border rounded-xl p-5 shadow-sm">
                <div className="flex items-start justify-between flex-wrap gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-gray-800 text-lg">{turf.name}</h3>
                      {statusBadge(turf.status)}
                    </div>
                    <p className="text-sm text-gray-500">📍 {turf.location}</p>
                    <p className="text-sm text-gray-500">💰 ₹{turf.pricePerHour}/hr</p>
                    <p className="text-sm text-gray-500">
                      🕐 {turf.operatingHours.open} – {turf.operatingHours.close}
                    </p>
                    <p className="text-sm text-gray-500">
                      🔄 Refund: {turf.refundPolicy.percentage}% if cancelled {turf.refundPolicy.hoursBefore}hrs before
                    </p>
                    <div className="mt-2 pt-2 border-t">
                      <p className="text-xs text-gray-400 font-semibold uppercase">Manager</p>
                      <p className="text-sm text-gray-700">{turf.manager?.name}</p>
                      <p className="text-xs text-gray-400">{turf.manager?.email}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprove(turf._id)}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                    >
                      ✅ Approve
                    </button>
                    <button
                      onClick={() => setRejectModal({ open: true, turfId: turf._id, reason: '' })}
                      className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-4 py-2 rounded-lg text-sm font-medium transition"
                    >
                      ❌ Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* All Turfs Tab */}
        {tab === 'turfs' && (
          <div className="overflow-x-auto bg-white rounded-xl border shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                <tr>
                  {['Turf', 'Location', 'Price/hr', 'Hours', 'Manager', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {allTurfs.map(turf => (
                  <tr key={turf._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{turf.name}</td>
                    <td className="px-4 py-3 text-gray-500">{turf.location}</td>
                    <td className="px-4 py-3 text-gray-700">₹{turf.pricePerHour}</td>
                    <td className="px-4 py-3 text-gray-500">{turf.operatingHours.open}–{turf.operatingHours.close}</td>
                    <td className="px-4 py-3 text-gray-500">{turf.manager?.name}</td>
                    <td className="px-4 py-3">{statusBadge(turf.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Managers Tab */}
        {tab === 'managers' && (
          <div className="overflow-x-auto bg-white rounded-xl border shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                <tr>
                  {['Manager', 'Email', 'Turf', 'Location', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {managers.map(m => (
                  <tr key={m._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{m.name}</td>
                    <td className="px-4 py-3 text-gray-500">{m.email}</td>
                    <td className="px-4 py-3 text-gray-700">{m.turf?.name || '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{m.turf?.location || '—'}</td>
                    <td className="px-4 py-3">{m.turf ? statusBadge(m.turf.status) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectModal.open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Reject Turf</h3>
            <p className="text-sm text-gray-500 mb-4">
              Provide a reason so the manager can fix and resubmit.
            </p>
            <textarea
              rows={3}
              placeholder="e.g. Location details incomplete, pricing too high..."
              value={rejectModal.reason}
              onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 mb-4"
            />
            <div className="flex gap-3">
              <button onClick={handleReject}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg text-sm font-medium">
                Confirm Reject
              </button>
              <button onClick={() => setRejectModal({ open: false, turfId: null, reason: '' })}
                className="flex-1 border text-gray-600 py-2 rounded-lg text-sm hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;