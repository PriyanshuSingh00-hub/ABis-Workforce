const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const { ATTENDANCE_STATUSES } = require('../models/Attendance');
const Employee = require('../models/Employee');
const { AppError } = require('../middleware/errorHandler');
const escapeRegex = require('../utils/escapeRegex');
const { toUtcDayStart, toUtcDayEnd, getTodayUtcBounds } = require('../utils/dateUtils');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const validateCheckTimes = (checkIn, checkOut, status) => {
  if (status === 'Absent') {
    return;
  }
  if (checkIn && checkOut && checkOut < checkIn) {
    throw new AppError('Check-out time cannot be earlier than check-in time', 400);
  }
};

/**
 * @desc    Record employee attendance
 * @route   POST /api/attendance
 */
const recordAttendance = async (req, res) => {
  const { employee, date, checkIn = '', checkOut = '', status, notes = '' } = req.body || {};

  if (!employee || !mongoose.Types.ObjectId.isValid(employee)) {
    throw new AppError('A valid employee ID is required', 400);
  }

  const employeeDoc = await Employee.findOne({ _id: employee, isDeleted: { $ne: true } });
  if (!employeeDoc) {
    throw new AppError('Referenced employee does not exist', 404);
  }

  const normalizedDate = toUtcDayStart(date);
  if (!normalizedDate) {
    throw new AppError('A valid attendance date is required', 400);
  }

  if (!status || !ATTENDANCE_STATUSES.includes(status)) {
    throw new AppError(
      `Attendance status must be one of: ${ATTENDANCE_STATUSES.join(', ')}`,
      400
    );
  }

  validateCheckTimes(checkIn, checkOut, status);

  const existing = await Attendance.findOne({ employee, date: normalizedDate });
  if (existing) {
    throw new AppError(
      `Attendance for ${employeeDoc.fullName} on ${normalizedDate.toISOString().slice(0, 10)} is already recorded`,
      409
    );
  }

  const attendance = await Attendance.create({
    employee,
    date: normalizedDate,
    checkIn: status === 'Absent' ? '' : checkIn,
    checkOut: status === 'Absent' ? '' : checkOut,
    status,
    notes,
  });

  await attendance.populate({
    path: 'employee',
    select: 'employeeId fullName email designation department',
    populate: { path: 'department', select: 'name' },
  });

  res.status(201).json({
    success: true,
    message: 'Attendance recorded successfully',
    data: attendance,
  });
};

/**
 * @desc    Get attendance records with date, employee, department, status, and search filters
 * @route   GET /api/attendance
 */
const getAttendanceRecords = async (req, res) => {
  const { date, startDate, endDate, employee, department, status, search } = req.query;
  const { pageNum, limitNum, skip } = parsePagination(req.query, 10);

  const filter = {};

  if (date) {
    const dayStart = toUtcDayStart(date);
    const dayEnd = toUtcDayEnd(date);
    if (!dayStart || !dayEnd) {
      throw new AppError('Invalid date filter', 400);
    }
    filter.date = { $gte: dayStart, $lte: dayEnd };
  } else if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      const s = toUtcDayStart(startDate);
      if (!s) throw new AppError('Invalid startDate filter', 400);
      filter.date.$gte = s;
    }
    if (endDate) {
      const e = toUtcDayEnd(endDate);
      if (!e) throw new AppError('Invalid endDate filter', 400);
      filter.date.$lte = e;
    }
  }

  if (status !== undefined && status !== '') {
    if (!ATTENDANCE_STATUSES.includes(status)) {
      throw new AppError(
        `Invalid status filter. Must be one of: ${ATTENDANCE_STATUSES.join(', ')}`,
        400
      );
    }
    filter.status = status;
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

  const [records, total, summaryAgg] = await Promise.all([
    Attendance.find(filter)
      .populate({
        path: 'employee',
        select: 'employeeId fullName email designation department',
        populate: { path: 'department', select: 'name' },
      })
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Attendance.countDocuments(filter),
    Attendance.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const summary = { total, present: 0, absent: 0, late: 0 };
  for (const row of summaryAgg) {
    if (row._id === 'Present') summary.present = row.count;
    if (row._id === 'Absent') summary.absent = row.count;
    if (row._id === 'Late') summary.late = row.count;
  }

  res.status(200).json({
    success: true,
    data: records,
    summary,
    pagination: buildPaginationMeta(total, pageNum, limitNum),
  });
};

/**
 * @desc    Get attendance summary for today and overall
 * @route   GET /api/attendance/summary
 */
const getAttendanceSummary = async (req, res) => {
  const { start, end } = getTodayUtcBounds();

  const [todayAgg, overallAgg] = await Promise.all([
    Attendance.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Attendance.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const formatCounts = (rows) => {
    const out = { total: 0, present: 0, absent: 0, late: 0 };
    for (const r of rows) {
      out.total += r.count;
      if (r._id === 'Present') out.present = r.count;
      if (r._id === 'Absent') out.absent = r.count;
      if (r._id === 'Late') out.late = r.count;
    }
    return out;
  };

  res.status(200).json({
    success: true,
    data: {
      today: formatCounts(todayAgg),
      overall: formatCounts(overallAgg),
    },
  });
};

/**
 * @desc    Update an attendance record
 * @route   PUT /api/attendance/:id
 */
const updateAttendance = async (req, res) => {
  const { id } = req.params;
  const existing = await Attendance.findById(id);
  if (!existing) {
    throw new AppError('Attendance record not found', 404);
  }

  const { date, checkIn, checkOut, status, notes } = req.body || {};
  const updates = {};

  if (date !== undefined) {
    const normalized = toUtcDayStart(date);
    if (!normalized) throw new AppError('Invalid attendance date', 400);
    const conflict = await Attendance.findOne({
      _id: { $ne: id },
      employee: existing.employee,
      date: normalized,
    });
    if (conflict) {
      throw new AppError('Another attendance record already exists for this employee on that date', 409);
    }
    updates.date = normalized;
  }

  const nextStatus = status !== undefined ? status : existing.status;
  if (status !== undefined) {
    if (!ATTENDANCE_STATUSES.includes(status)) {
      throw new AppError(
        `Attendance status must be one of: ${ATTENDANCE_STATUSES.join(', ')}`,
        400
      );
    }
    updates.status = status;
  }

  const nextCheckIn = checkIn !== undefined ? checkIn : existing.checkIn;
  const nextCheckOut = checkOut !== undefined ? checkOut : existing.checkOut;
  validateCheckTimes(nextCheckIn, nextCheckOut, nextStatus);

  if (nextStatus === 'Absent') {
    updates.checkIn = '';
    updates.checkOut = '';
  } else {
    if (checkIn !== undefined) updates.checkIn = checkIn;
    if (checkOut !== undefined) updates.checkOut = checkOut;
  }

  if (notes !== undefined) {
    updates.notes = notes;
  }

  const updated = await Attendance.findByIdAndUpdate(id, updates, {
    returnDocument: 'after',
    runValidators: true,
  }).populate({
    path: 'employee',
    select: 'employeeId fullName email designation department',
    populate: { path: 'department', select: 'name' },
  });

  res.status(200).json({
    success: true,
    message: 'Attendance record updated successfully',
    data: updated,
  });
};

/**
 * @desc    Delete an attendance record
 * @route   DELETE /api/attendance/:id
 */
const deleteAttendance = async (req, res) => {
  const deleted = await Attendance.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Attendance record not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Attendance record deleted successfully',
  });
};

module.exports = {
  recordAttendance,
  getAttendanceRecords,
  getAttendanceSummary,
  updateAttendance,
  deleteAttendance,
};
