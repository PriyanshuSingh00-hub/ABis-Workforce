const mongoose = require('mongoose');
const Leave = require('../models/Leave');
const { LEAVE_TYPES, LEAVE_STATUSES } = require('../models/Leave');
const Employee = require('../models/Employee');
const { AppError } = require('../middleware/errorHandler');
const escapeRegex = require('../utils/escapeRegex');
const { toUtcDayStart, toUtcDayEnd, getTodayUtcBounds } = require('../utils/dateUtils');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * @desc    Apply for leave
 * @route   POST /api/leaves
 */
const applyLeave = async (req, res) => {
  const { employee, leaveType, startDate, endDate, reason } = req.body || {};

  if (!employee || !mongoose.Types.ObjectId.isValid(employee)) {
    throw new AppError('A valid employee ID is required', 400);
  }

  const employeeDoc = await Employee.findOne({ _id: employee, isDeleted: { $ne: true } });
  if (!employeeDoc) {
    throw new AppError('Referenced employee does not exist', 404);
  }

  const start = toUtcDayStart(startDate);
  const end = toUtcDayStart(endDate);

  if (!start || !end) {
    throw new AppError('Valid start date and end date are required', 400);
  }

  if (end < start) {
    throw new AppError('End date cannot be earlier than start date', 400);
  }

  // Prevent overlapping leave requests with Pending or Approved leaves
  const overlapping = await Leave.findOne({
    employee,
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $lte: end },
    endDate: { $gte: start },
  });

  if (overlapping) {
    throw new AppError(
      `Overlapping ${overlapping.status.toLowerCase()} leave already exists from ${overlapping.startDate
        .toISOString()
        .slice(0, 10)} to ${overlapping.endDate.toISOString().slice(0, 10)}`,
      409
    );
  }

  const totalDays = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY) + 1;

  const leave = await Leave.create({
    employee,
    leaveType,
    startDate: start,
    endDate: end,
    totalDays,
    reason,
  });

  await leave.populate({
    path: 'employee',
    select: 'employeeId fullName email designation department',
    populate: { path: 'department', select: 'name' },
  });

  res.status(201).json({
    success: true,
    message: 'Leave application submitted successfully',
    data: leave,
  });
};

/**
 * @desc    Get leave requests with status, type, employee, department, date, and search filters
 * @route   GET /api/leaves
 */
const getLeaveRequests = async (req, res) => {
  const { status, leaveType, employee, department, startDate, endDate, search } = req.query;
  const { pageNum, limitNum, skip } = parsePagination(req.query, 10);

  const filter = {};

  if (status !== undefined && status !== '') {
    if (!LEAVE_STATUSES.includes(status)) {
      throw new AppError(
        `Invalid status filter. Must be one of: ${LEAVE_STATUSES.join(', ')}`,
        400
      );
    }
    filter.status = status;
  }

  if (leaveType !== undefined && leaveType !== '') {
    if (!LEAVE_TYPES.includes(leaveType)) {
      throw new AppError(
        `Invalid leaveType filter. Must be one of: ${LEAVE_TYPES.join(', ')}`,
        400
      );
    }
    filter.leaveType = leaveType;
  }

  if (startDate) {
    const s = toUtcDayStart(startDate);
    if (!s) throw new AppError('Invalid startDate filter', 400);
    filter.endDate = { ...(filter.endDate || {}), $gte: s };
  }

  if (endDate) {
    const e = toUtcDayEnd(endDate);
    if (!e) throw new AppError('Invalid endDate filter', 400);
    filter.startDate = { ...(filter.startDate || {}), $lte: e };
  }

  if (employee !== undefined && employee !== '') {
    if (!mongoose.Types.ObjectId.isValid(employee)) {
      throw new AppError(`Invalid employee filter ID: '${employee}'`, 400);
    }
    filter.employee = employee;
  } else if (department || (typeof search === 'string' && search.trim())) {
    const empFilter = { isDeleted: { $ne: true } };
    if (department) {
      if (!mongoose.Types.ObjectId.isValid(department)) {
        throw new AppError(`Invalid department filter ID: '${department}'`, 400);
      }
      empFilter.department = department;
    }
    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      empFilter.$or = [{ fullName: regex }, { employeeId: regex }, { email: regex }];
    }
    const matchingEmployees = await Employee.find(empFilter).select('_id').lean();
    filter.employee = { $in: matchingEmployees.map((e) => e._id) };
  }

  const [leaves, total] = await Promise.all([
    Leave.find(filter)
      .populate({
        path: 'employee',
        select: 'employeeId fullName email designation department',
        populate: { path: 'department', select: 'name' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Leave.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: leaves,
    pagination: buildPaginationMeta(total, pageNum, limitNum),
  });
};

/**
 * @desc    Get leave summary statistics
 * @route   GET /api/leaves/summary
 */
const getLeaveSummary = async (req, res) => {
  const { start, end } = getTodayUtcBounds();

  const [statusAgg, onLeaveTodayEmployees] = await Promise.all([
    Leave.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Leave.distinct('employee', {
      status: 'Approved',
      startDate: { $lte: end },
      endDate: { $gte: start },
    }),
  ]);

  const summary = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    currentlyOnLeave: onLeaveTodayEmployees.length,
  };

  for (const row of statusAgg) {
    summary.total += row.count;
    if (row._id === 'Pending') summary.pending = row.count;
    if (row._id === 'Approved') summary.approved = row.count;
    if (row._id === 'Rejected') summary.rejected = row.count;
  }

  res.status(200).json({
    success: true,
    data: summary,
  });
};

/**
 * @desc    Approve or reject a leave request
 * @route   PATCH /api/leaves/:id/status
 */
const reviewLeaveRequest = async (req, res) => {
  const { id } = req.params;
  const { status, reviewComment = '', reviewedBy = 'HR Administrator' } = req.body || {};

  if (!['Approved', 'Rejected'].includes(status)) {
    throw new AppError("Status must be 'Approved' or 'Rejected'", 400);
  }

  const leave = await Leave.findById(id);
  if (!leave) {
    throw new AppError('Leave request not found', 404);
  }

  if (status === 'Approved') {
    const overlap = await Leave.findOne({
      _id: { $ne: id },
      employee: leave.employee,
      status: 'Approved',
      startDate: { $lte: leave.endDate },
      endDate: { $gte: leave.startDate },
    });
    if (overlap) {
      throw new AppError('Cannot approve: employee already has an approved leave in this date range', 409);
    }
  }

  leave.status = status;
  leave.reviewComment = typeof reviewComment === 'string' ? reviewComment.trim() : '';
  leave.reviewedBy = typeof reviewedBy === 'string' && reviewedBy.trim() ? reviewedBy.trim() : 'HR Administrator';
  leave.reviewedAt = new Date();
  await leave.save();

  await leave.populate({
    path: 'employee',
    select: 'employeeId fullName email designation department',
    populate: { path: 'department', select: 'name' },
  });

  res.status(200).json({
    success: true,
    message: `Leave request ${status.toLowerCase()} successfully`,
    data: leave,
  });
};

/**
 * @desc    Delete a leave request
 * @route   DELETE /api/leaves/:id
 */
const deleteLeaveRequest = async (req, res) => {
  const deleted = await Leave.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Leave request not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Leave request deleted successfully',
  });
};

module.exports = {
  applyLeave,
  getLeaveRequests,
  getLeaveSummary,
  reviewLeaveRequest,
  deleteLeaveRequest,
};
