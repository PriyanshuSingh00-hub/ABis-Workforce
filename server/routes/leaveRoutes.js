const express = require('express');
const {
  applyLeave,
  getLeaveRequests,
  getLeaveSummary,
  reviewLeaveRequest,
  deleteLeaveRequest,
} = require('../controllers/leaveController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.get('/summary', getLeaveSummary);
router.route('/').post(applyLeave).get(getLeaveRequests);

router.patch('/:id/status', validateObjectId('id'), reviewLeaveRequest);
router.delete('/:id', validateObjectId('id'), deleteLeaveRequest);

module.exports = router;
