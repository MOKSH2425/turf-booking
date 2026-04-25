import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Unauthorized from './components/Unauthorized';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import CustomerDashboard from './pages/CustomerDashboard';
import BookingPage from './pages/BookingPage';
import { SocketProvider } from './context/SocketContext';

// Wrapper so CustomerDashboard can navigate to booking page (Phase 6)
const CustomerWrapper = () => {
  const navigate = useNavigate();
  return (
    <CustomerDashboard
      onSelectTurf={(turfId) => navigate(`/customer/book/${turfId}`)}
    />
  );
};

const App = () => {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Admin */}
            <Route path="/admin" element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } />

            {/* Manager */}
            <Route path="/manager" element={
              <ProtectedRoute role="manager">
                <ManagerDashboard />
              </ProtectedRoute>
            } />

            {/* Customer */}
            <Route path="/customer" element={
              <ProtectedRoute role="customer">
                <CustomerWrapper />
              </ProtectedRoute>
            } />

            {/* Booking Page */}
            <Route path="/customer/book/:turfId" element={
              <ProtectedRoute role="customer">
                <BookingPage />
              </ProtectedRoute>
            } />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
};

export default App;