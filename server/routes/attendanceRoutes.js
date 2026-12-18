const express = require('express');
const {
  recordAttendance,
  getAttendanceRecords,
  getAttendanceSummary,
  updateAttendance,
  deleteAttendance,
} = require('../controllers/attendanceController');
const validateObjectId = require('../middleware/validateObjectId');
const { authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/summary', getAttendanceSummary);
router.route('/').post(authorize('Super Admin', 'HR Manager', 'HR Staff'), recordAttendance).get(getAttendanceRecords);

router
  .route('/:id')
  .put(validateObjectId('id'), authorize('Super Admin', 'HR Manager', 'HR Staff'), updateAttendance)
  .delete(validateObjectId('id'), authorize('Super Admin', 'HR Manager'), deleteAttendance);

module.exports = router;
