const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const { AppError } = require('../middleware/errorHandler');
const { toUtcDayStart, toUtcDayEnd } = require('../utils/dateUtils');

const REPORT_TYPES = ['employees', 'departments', 'attendance', 'leaves', 'status'];

/**
 * @desc    Generate dynamic workforce reports from MongoDB
 * @route   GET /api/reports
 */
const getWorkforceReport = async (req, res) => {
  const { type = 'employees', department, startDate, endDate, status } = req.query;

  if (!REPORT_TYPES.includes(type)) {
    throw new AppError(
      `Invalid report type '${type}'. Must be one of: ${REPORT_TYPES.join(', ')}`,
      400
    );
  }

  if (department && !mongoose.Types.ObjectId.isValid(department)) {
    throw new AppError(`Invalid department filter ID: '${department}'`, 400);
  }

  const parsedStart = startDate ? toUtcDayStart(startDate) : null;
  const parsedEnd = endDate ? toUtcDayEnd(endDate) : null;
  if (startDate && !parsedStart) throw new AppError('Invalid startDate filter', 400);
  if (endDate && !parsedEnd) throw new AppError('Invalid endDate filter', 400);

  if (type === 'employees' || type === 'status') {
    const filter = { isDeleted: { $ne: true } };
    if (department) filter.department = department;
    if (status) filter.status = status;
    if (parsedStart || parsedEnd) {
      filter.joiningDate = {};
      if (parsedStart) filter.joiningDate.$gte = parsedStart;
      if (parsedEnd) filter.joiningDate.$lte = parsedEnd;
    }

    const employees = await Employee.find(filter)
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const active = employees.filter((e) => e.status === 'Active').length;
    const inactive = employees.filter((e) => e.status === 'Inactive').length;
    const byType = employees.reduce((acc, e) => {
      acc[e.employmentType] = (acc[e.employmentType] || 0) + 1;
      return acc;
    }, {});

    return res.status(200).json({
      success: true,
      type,
      summary: {
        totalRecords: employees.length,
        active,
        inactive,
        byType,
      },
      data: employees,
    });
  }

  if (type === 'departments') {
    const departments = await Department.aggregate([
      ...(department ? [{ $match: { _id: new mongoose.Types.ObjectId(department) } }] : []),
      {
        $lookup: {
          from: 'employees',
          let: { deptId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$department', '$$deptId'] },
                    { $ne: ['$isDeleted', true] },
                  ],
                },
              },
            },
          ],
          as: 'employees',
        },
      },
      {
        $project: {
          name: 1,
          description: 1,
          departmentHead: 1,
          status: 1,
          createdDate: 1,
          totalEmployees: { $size: '$employees' },
          activeEmployees: {
            $size: {
              $filter: {
                input: '$employees',
                as: 'e',
                cond: { $eq: ['$$e.status', 'Active'] },
              },
            },
          },
          inactiveEmployees: {
            $size: {
              $filter: {
                input: '$employees',
                as: 'e',
                cond: { $eq: ['$$e.status', 'Inactive'] },
              },
            },
          },
        },
      },
      { $sort: { totalEmployees: -1, name: 1 } },
    ]);

    const totalHeadcount = departments.reduce((sum, d) => sum + d.totalEmployees, 0);

    return res.status(200).json({
      success: true,
      type,
      summary: {
        totalDepartments: departments.length,
        totalHeadcount,
        activeDepartments: departments.filter((d) => d.status === 'Active').length,
      },
      data: departments,
    });
  }

  if (type === 'attendance') {
    const filter = {};
    if (status) filter.status = status;
    if (parsedStart || parsedEnd) {
      filter.date = {};
      if (parsedStart) filter.date.$gte = parsedStart;
      if (parsedEnd) filter.date.$lte = parsedEnd;
    }
    if (department) {
      const deptEmployees = await Employee.find({
        department,
        isDeleted: { $ne: true },
      })
        .select('_id')
        .lean();
      filter.employee = { $in: deptEmployees.map((e) => e._id) };
    }

    const records = await Attendance.find(filter)
      .populate({
        path: 'employee',
        select: 'employeeId fullName designation department',
        populate: { path: 'department', select: 'name' },
      })
      .sort({ date: -1 })
      .limit(500)
      .lean();

    const summary = {
      totalRecords: records.length,
      present: records.filter((r) => r.status === 'Present').length,
      absent: records.filter((r) => r.status === 'Absent').length,
      late: records.filter((r) => r.status === 'Late').length,
    };

    return res.status(200).json({
      success: true,
      type,
      summary,
      data: records,
    });
  }

  // type === 'leaves'
  const filter = {};
  if (status) filter.status = status;
  if (parsedStart) filter.endDate = { $gte: parsedStart };
  if (parsedEnd) filter.startDate = { ...(filter.startDate || {}), $lte: parsedEnd };
  if (department) {
    const deptEmployees = await Employee.find({
      department,
      isDeleted: { $ne: true },
    })
      .select('_id')
      .lean();
    filter.employee = { $in: deptEmployees.map((e) => e._id) };
  }

  const leaves = await Leave.find(filter)
    .populate({
      path: 'employee',
      select: 'employeeId fullName designation department',
      populate: { path: 'department', select: 'name' },
    })
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();

  const summary = {
    totalRequests: leaves.length,
    pending: leaves.filter((l) => l.status === 'Pending').length,
    approved: leaves.filter((l) => l.status === 'Approved').length,
    rejected: leaves.filter((l) => l.status === 'Rejected').length,
    totalLeaveDays: leaves
      .filter((l) => l.status === 'Approved')
      .reduce((sum, l) => sum + (l.totalDays || 0), 0),
  };

  return res.status(200).json({
    success: true,
    type,
    summary,
    data: leaves,
  });
};

module.exports = {
  getWorkforceReport,
};
