const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');

async function updateAdmin() {
  try {
    await connectDB();

    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      console.log('No admin user found to update.');
      return;
    }

    admin.email = 'prince7079@gmail.com';
    admin.password = 'Prince7079@';
    await admin.save(); // will hash password via pre-save hook

    console.log('Admin user updated successfully.');
  } catch (err) {
    console.error('Failed to update admin user:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

updateAdmin();
