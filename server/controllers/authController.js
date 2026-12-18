const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { USER_ROLES } = require('../models/User');
const { AppError } = require('../middleware/errorHandler');

const safeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
});

const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password', 401);
  }

  const validPassword = await user.comparePassword(password);
  if (!validPassword) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!process.env.JWT_SECRET) {
    throw new AppError('Server authentication is not configured', 500);
  }

  const token = jwt.sign(
    { role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { subject: user._id.toString(), expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: safeUser(user),
    },
  });
};

const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    data: safeUser(req.user),
  });
};

const logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

const createUser = async (req, res) => {
  const { name, email, password, role } = req.body || {};

  if (!name || !email || !password || !role) {
    throw new AppError('Name, email, password, and role are required', 400);
  }
  if (String(password).length < 8) {
    throw new AppError('Password must be at least 8 characters', 400);
  }
  if (!USER_ROLES.includes(role)) {
    throw new AppError(`Role must be one of: ${USER_ROLES.join(', ')}`, 400);
  }

  const user = await User.create({
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    password,
    role,
  });

  res.status(201).json({
    success: true,
    message: 'User account created successfully',
    data: safeUser(user),
  });
};

const getUsers = async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    data: users,
  });
};

module.exports = { login, getMe, logout, createUser, getUsers };
