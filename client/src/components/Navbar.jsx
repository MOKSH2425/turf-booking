import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const roleColors = {
  admin:    'bg-purple-600',
  manager:  'bg-blue-600',
  customer: 'bg-green-600',
};

const roleLabels = {
  admin:    '👑 Admin',
  manager:  '🏟️ Manager',
  customer: '🏃 Customer',
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className={`${roleColors[user?.role]} text-white px-6 py-4 flex items-center justify-between shadow-md`}>
      <div className="flex items-center gap-3">
        <span className="text-2xl">⚽</span>
        <span className="text-xl font-bold tracking-tight">TurfBook</span>
        <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full ml-2">
          {roleLabels[user?.role]}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm opacity-80">Hello, {user?.name}</span>
        <button
          onClick={handleLogout}
          className="bg-white/20 hover:bg-white/30 text-sm px-4 py-1.5 rounded-lg transition"
        >
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;