const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');

const DEMO_USERS = [
  {
    name: 'Demo Super Administrator',
    email: 'superadmin@demo.abis',
    password: 'Demo-Super-123!',
    role: 'Super Admin',
  },
  {
    name: 'Demo HR Manager',
    email: 'hrmanager@demo.abis',
    password: 'Demo-HRManager-123!',
    role: 'HR Manager',
  },
  {
    name: 'Demo HR Executive',
    email: 'hrexecutive@demo.abis',
    password: 'Demo-HRExecutive-123!',
    role: 'HR Staff',
  },
  {
    name: 'Demo Department Manager',
    email: 'deptmanager@demo.abis',
    password: 'Demo-DeptManager-123!',
    role: 'Department Manager',
  },
  {
    name: 'Demo Employee',
    email: 'employee@demo.abis',
    password: 'Demo-Employee-123!',
    role: 'Employee',
  },
];

const seedDemoUsers = async () => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo users cannot be seeded in production');
  }
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(process.env.MONGO_URI);

  for (const demoUser of DEMO_USERS) {
    const existing = await User.findOne({ email: demoUser.email }).select('+password');
    if (existing) {
      existing.name = demoUser.name;
      existing.role = demoUser.role;
      existing.isActive = true;
      existing.password = demoUser.password;
      await existing.save();
    } else {
      await User.create(demoUser);
    }
  }

  console.log(`Development demo users ensured: ${DEMO_USERS.length}`);
  await mongoose.disconnect();
};

seedDemoUsers().catch(async (err) => {
  console.error(err.message);
  await mongoose.disconnect();
  process.exit(1);
});
