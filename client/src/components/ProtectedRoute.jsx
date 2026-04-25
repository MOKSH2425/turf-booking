import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Redirects to login if not authenticated
const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-lg text-gray-500 animate-pulse">Loading...</div>
    </div>
  );

  if (!user) return <Navigate to="/login" replace />;

  if (role && user.role !== role)
    return <Navigate to="/unauthorized" replace />;

  return children;
};

export default ProtectedRoute;