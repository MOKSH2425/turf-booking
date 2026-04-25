const express = require('express');
const router = express.Router();
const { protect, roleGuard } = require('../middleware/authMiddleware');
const {
  getDashboard, getAllTurfs, getPendingTurfs,
  approveTurf, rejectTurf, getAllManagers
} = require('../controllers/adminController');

// All admin routes are protected + admin-only
router.use(protect, roleGuard('admin'));

router.get('/dashboard',       getDashboard);
router.get('/turfs',           getAllTurfs);
router.get('/turfs/pending',   getPendingTurfs);
router.put('/turfs/:id/approve', approveTurf);
router.put('/turfs/:id/reject',  rejectTurf);
router.get('/managers',        getAllManagers);

module.exports = router;