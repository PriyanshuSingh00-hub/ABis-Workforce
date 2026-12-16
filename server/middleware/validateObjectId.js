const mongoose = require('mongoose');
const { AppError } = require('./errorHandler');

/**
 * Middleware factory to validate that a route parameter is a valid MongoDB ObjectId.
 */
const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const id = req.params[paramName];

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError(`Invalid ${paramName} format: '${id}'`, 400));
  }

  next();
};

module.exports = validateObjectId;
