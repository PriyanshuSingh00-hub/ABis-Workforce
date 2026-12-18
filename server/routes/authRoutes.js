const express = require('express');
const { login, getMe, logout, createUser, getUsers } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/login', login);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.route('/users')
  .get(protect, authorize('Super Admin'), getUsers)
  .post(protect, authorize('Super Admin'), createUser);

module.exports = router;
