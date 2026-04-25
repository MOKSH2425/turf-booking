const User = require('../models/User');
const Turf = require('../models/Turf');
const Booking = require('../models/Booking');

// GET /api/admin/dashboard
const getDashboard = async (req, res) => {
  try {
    const totalManagers  = await User.countDocuments({ role: 'manager' });
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalTurfs     = await Turf.countDocuments();
    const pendingTurfs   = await Turf.countDocuments({ status: 'pending' });
    const totalBookings  = await Booking.countDocuments({ status: 'confirmed' });

    res.json({ totalManagers, totalCustomers, totalTurfs, pendingTurfs, totalBookings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/admin/turfs  — all turfs with manager info
const getAllTurfs = async (req, res) => {
  try {
    const turfs = await Turf.find()
      .populate('manager', 'name email')
      .sort({ createdAt: -1 });
    res.json(turfs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/admin/turfs/pending
const getPendingTurfs = async (req, res) => {
  try {
    const turfs = await Turf.find({ status: 'pending' })
      .populate('manager', 'name email')
      .sort({ createdAt: -1 });
    res.json(turfs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/admin/turfs/:id/approve
const approveTurf = async (req, res) => {
  try {
    const turf = await Turf.findById(req.params.id);
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    turf.status = 'approved';
    turf.rejectionReason = '';
    await turf.save();

    res.json({ message: 'Turf approved successfully', turf });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/admin/turfs/:id/reject
const rejectTurf = async (req, res) => {
  try {
    const { reason } = req.body;
    const turf = await Turf.findById(req.params.id);
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    turf.status = 'rejected';
    turf.rejectionReason = reason || 'No reason provided';
    await turf.save();

    res.json({ message: 'Turf rejected', turf });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/admin/managers — all managers with their turf
const getAllManagers = async (req, res) => {
  try {
    const managers = await User.find({ role: 'manager' }).select('-password');
    const result = await Promise.all(managers.map(async (manager) => {
      const turf = await Turf.findOne({ manager: manager._id });
      return { ...manager.toObject(), turf };
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getDashboard, getAllTurfs, getPendingTurfs, approveTurf, rejectTurf, getAllManagers };