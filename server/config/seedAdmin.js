const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
dotenv.config();

const User = require('../models/User');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const exists = await User.findOne({ email: 'admin@turf.com' });
  if (exists) {
    console.log('ℹ️  Admin already exists');
  } else {
    const hashed = await bcrypt.hash('admin123', 10);
    await User.create({ name: 'Super Admin', email: 'admin@turf.com', password: hashed, role: 'admin' });
    console.log('✅ Admin seeded — email: admin@turf.com | password: admin123');
  }
  process.exit();
};

seed();