import API from './axios';

export const getApprovedTurfs   = ()           => API.get('/customer/turfs');
export const getTurfById        = (id)         => API.get(`/customer/turfs/${id}`);
export const getAvailableSlots  = (id, date)   => API.get(`/customer/turfs/${id}/slots?date=${date}`);
export const getMyBookings      = ()           => API.get('/customer/bookings');
export const cancelBooking      = (id)         => API.post(`/bookings/${id}/cancel`);
export const processPayment     = (data)       => API.post('/payments/process', data);
export const getTurfReviews = (turfId) => API.get(`/reviews/turf/${turfId}`);
export const submitReview   = (data)   => API.post('/reviews', data);
export const getMyReviews   = ()       => API.get('/reviews/my');