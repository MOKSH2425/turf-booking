import API from './axios';

export const getManagerDashboard = ()     => API.get('/manager/dashboard');
export const resubmitTurf        = (data) => API.put('/manager/turf', data);
export const getManagerBookings  = ()     => API.get('/manager/bookings');
export const getManagerReviews = () => API.get('/reviews/manager');