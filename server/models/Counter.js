const mongoose = require('mongoose');

/**
 * Stores atomic sequence counters (e.g., for generating ABIS-0001 employee IDs).
 */
const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  seq: {
    type: Number,
    default: 0,
  },
});

module.exports = mongoose.model('Counter', counterSchema);
