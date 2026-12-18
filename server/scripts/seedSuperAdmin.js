const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');

const seedSuperAdmin = async () => {
  const name = process.env.SUPER_ADMIN_NAME;
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }
  if (!name || !email || !password) {
    throw new Error(
      'Set SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, and SUPER_ADMIN_PASSWORD environment variables'
    );
  }
  if (password.length < 8) {
    throw new Error('SUPER_ADMIN_PASSWORD must be at least 8 characters');
  }

  await mongoose.connect(process.env.MONGO_URI);

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    existing.name = name.trim();
    existing.role = 'Super Admin';
    existing.isActive = true;
    await existing.save();
    console.log(`Super Admin account ensured for ${normalizedEmail}`);
  } else {
    await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'Super Admin',
      isActive: true,
    });
    console.log(`Super Admin account created for ${normalizedEmail}`);
  }

  await mongoose.disconnect();
};

seedSuperAdmin().catch(async (err) => {
  console.error(err.message);
  await mongoose.disconnect();
  process.exit(1);
});
