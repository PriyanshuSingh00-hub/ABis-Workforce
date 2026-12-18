const express = require('express');
const {
  applyLeave,
  getLeaveRequests,
  getLeaveSummary,
  reviewLeaveRequest,
  deleteLeaveRequest,
} = require('../controllers/leaveController');
const validateObjectId = require('../middleware/validateObjectId');
const { authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/summary', getLeaveSummary);
router.route('/').post(authorize('Super Admin', 'HR Manager', 'HR Staff'), applyLeave).get(getLeaveRequests);

router.patch(
  '/:id/status',
  validateObjectId('id'),
  authorize('Super Admin', 'HR Manager'),
  reviewLeaveRequest
);
router.delete('/:id', validateObjectId('id'), authorize('Super Admin', 'HR Manager'), deleteLeaveRequest);

module.exports = router;
