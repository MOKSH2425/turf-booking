import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { registerUser } from '../api/auth';

const Register = () => {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [role,  setRole]  = useState('customer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '', email: '', password: '',
    // Manager fields
    turfName: '', location: '', pricePerHour: '',
    openTime: '06:00', closeTime: '22:00',
    refundPercentage: '75', refundHours: '24'
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { name: form.name, email: form.email, password: form.password, role };

      if (role === 'manager') {
        payload.turfName      = form.turfName;
        payload.location      = form.location;
        payload.pricePerHour  = Number(form.pricePerHour);
        payload.operatingHours = { open: form.openTime, close: form.closeTime };
        payload.refundPolicy  = {
          percentage:  Number(form.refundPercentage),
          hoursBefore: Number(form.refundHours)
        };
      }

      const { data } = await registerUser(payload);
      login(data.token, data.user);

      const routes = { manager: '/manager', customer: '/customer' };
      navigate(routes[data.user.role] || '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-lg p-8">

        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">⚽</div>
          <h1 className="text-2xl font-bold text-gray-800">Create Account</h1>
          <p className="text-gray-500 text-sm mt-1">Join TurfBook today</p>
        </div>

        {/* Role Toggle */}
        <div className="flex rounded-lg border border-gray-200 p-1 mb-6 gap-1">
          {['customer', 'manager'].map((r) => (
            <button
              key={r} type="button"
              onClick={() => setRole(r)}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
                role === r
                  ? 'bg-green-600 text-white shadow'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {r === 'customer' ? '🏃 Customer' : '🏟️ Turf Manager'}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg p-3 mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Common Fields */}
          <div className="grid grid-cols-1 gap-4">
            {[
              { label: 'Full Name',  name: 'name',     type: 'text',     placeholder: 'John Doe' },
              { label: 'Email',      name: 'email',    type: 'email',    placeholder: 'you@example.com' },
              { label: 'Password',   name: 'password', type: 'password', placeholder: '••••••••' },
            ].map(f => (
              <div key={f.name}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
                <input
                  type={f.type} name={f.name}
                  value={form[f.name]} onChange={handleChange}
                  placeholder={f.placeholder} required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>
            ))}
          </div>

          {/* Manager-only Fields */}
          {role === 'manager' && (
            <div className="border border-green-100 bg-green-50 rounded-xl p-4 space-y-4">
              <p className="text-sm font-semibold text-green-700">🏟️ Turf Details</p>

              {[
                { label: 'Turf Name', name: 'turfName', type: 'text', placeholder: 'Green Arena' },
                { label: 'Location',  name: 'location', type: 'text', placeholder: 'Ahmedabad, Gujarat' },
                { label: 'Price Per Hour (₹)', name: 'pricePerHour', type: 'number', placeholder: '500' },
              ].map(f => (
                <div key={f.name}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
                  <input
                    type={f.type} name={f.name}
                    value={form[f.name]} onChange={handleChange}
                    placeholder={f.placeholder} required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
              ))}

              {/* Operating Hours */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Operating Hours</label>
                <div className="flex gap-3 items-center">
                  <input type="time" name="openTime"  value={form.openTime}  onChange={handleChange}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
                  <span className="text-gray-400 text-sm">to</span>
                  <input type="time" name="closeTime" value={form.closeTime} onChange={handleChange}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
                </div>
              </div>

              {/* Refund Policy */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Refund Policy</label>
                <div className="flex gap-3 items-center">
                  <div className="flex-1">
                    <input type="number" name="refundPercentage"
                      value={form.refundPercentage} onChange={handleChange}
                      placeholder="75" min="0" max="100" required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                    />
                    <p className="text-xs text-gray-400 mt-1">Refund %</p>
                  </div>
                  <span className="text-gray-400 text-sm">if cancelled</span>
                  <div className="flex-1">
                    <input type="number" name="refundHours"
                      value={form.refundHours} onChange={handleChange}
                      placeholder="24" min="1" required
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                    />
                    <p className="text-xs text-gray-400 mt-1">Hours before</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit" disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-60"
          >
            {loading ? 'Creating account...' : role === 'manager' ? 'Register as Manager' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-green-600 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;