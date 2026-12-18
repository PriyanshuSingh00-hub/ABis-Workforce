const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('./errorHandler');

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401);
    }

    const token = header.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication required', 401);
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new AppError('Server authentication is not configured', 500);
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.sub).select('-password');

    if (!user || !user.isActive) {
      throw new AppError('Account is unavailable or inactive', 401);
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid or expired authentication token', 401));
      return;
    }
    if (err instanceof jwt.TokenExpiredError) {
      next(new AppError('Authentication session has expired', 401));
      return;
    }
    next(err);
  }
};

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    next(new AppError('You do not have permission to perform this operation', 403));
    return;
  }
  next();
};

module.exports = { protect, authorize };
