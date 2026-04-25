import API from './axios';

export const getAdminDashboard  = () => API.get('/admin/dashboard');
export const getAllTurfs         = () => API.get('/admin/turfs');
export const getPendingTurfs    = () => API.get('/admin/turfs/pending');
export const getAllManagers      = () => API.get('/admin/managers');
export const approveTurf        = (id)           => API.put(`/admin/turfs/${id}/approve`);
export const rejectTurf         = (id, reason)   => API.put(`/admin/turfs/${id}/reject`, { reason });