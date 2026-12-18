const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const { getTodayUtcBounds } = require('../utils/dateUtils');

/**
 * @desc    Get live workforce statistics and summaries for the Dashboard Overview
 * @route   GET /api/dashboard/overview
 */
const getDashboardOverview = async (req, res) => {
  const { start, end } = getTodayUtcBounds();
  const nonDeletedMatch = { isDeleted: { $ne: true } };

  const [
    totalEmployees,
    activeEmployees,
    inactiveEmployees,
    totalDepartments,
    onLeaveEmployeeIds,
    recentEmployees,
    departmentDistribution,
    employmentTypeAgg,
    attendanceTodayAgg,
    attendanceOverallAgg,
    leaveStatusAgg,
    pendingLeaves,
  ] = await Promise.all([
    Employee.countDocuments(nonDeletedMatch),
    Employee.countDocuments({ ...nonDeletedMatch, status: 'Active' }),
    Employee.countDocuments({ ...nonDeletedMatch, status: 'Inactive' }),
    Department.countDocuments(),
    Leave.distinct('employee', {
      status: 'Approved',
      startDate: { $lte: end },
      endDate: { $gte: start },
    }),
    Employee.find(nonDeletedMatch)
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Department.aggregate([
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
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
              },
            },
          ],
          as: 'empStats',
        },
      },
      {
        $project: {
          name: 1,
          status: 1,
          activeCount: {
            $ifNull: [
              {
                $arrayElemAt: [
                  {
                    $map: {
                      input: {
                        $filter: {
                          input: '$empStats',
                          as: 's',
                          cond: { $eq: ['$$s._id', 'Active'] },
                        },
                      },
                      as: 'item',
                      in: '$$item.count',
                    },
                  },
                  0,
                ],
              },
              0,
            ],
          },
          employeeCount: {
            $sum: '$empStats.count',
          },
        },
      },
      { $sort: { employeeCount: -1, name: 1 } },
    ]),
    Employee.aggregate([
      { $match: nonDeletedMatch },
      { $group: { _id: '$employmentType', count: { $sum: 1 } } },
    ]),
    Attendance.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Attendance.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Leave.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Leave.find({ status: 'Pending' })
      .populate({
        path: 'employee',
        select: 'employeeId fullName designation department',
        populate: { path: 'department', select: 'name' },
      })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  // Filter on-leave count to non-deleted employees
  const activeOnLeaveCount =
    onLeaveEmployeeIds.length > 0
      ? await Employee.countDocuments({
          _id: { $in: onLeaveEmployeeIds },
          isDeleted: { $ne: true },
        })
      : 0;

  const formatAttendance = (rows) => {
    const out = { total: 0, present: 0, absent: 0, late: 0 };
    for (const r of rows) {
      out.total += r.count;
      if (r._id === 'Present') out.present = r.count;
      if (r._id === 'Absent') out.absent = r.count;
      if (r._id === 'Late') out.late = r.count;
    }
    return out;
  };

  const leaveSummary = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    currentlyOnLeave: activeOnLeaveCount,
  };
  for (const r of leaveStatusAgg) {
    leaveSummary.total += r.count;
    if (r._id === 'Pending') leaveSummary.pending = r.count;
    if (r._id === 'Approved') leaveSummary.approved = r.count;
    if (r._id === 'Rejected') leaveSummary.rejected = r.count;
  }

  const employmentTypeBreakdown = ['Full-time', 'Part-time', 'Intern', 'Contract'].map((type) => {
    const found = employmentTypeAgg.find((r) => r._id === type);
    return { type, count: found ? found.count : 0 };
  });

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalEmployees,
        activeEmployees,
        inactiveEmployees,
        totalDepartments,
        employeesOnLeave: activeOnLeaveCount,
      },
      recentEmployees,
      departmentDistribution,
      employmentTypeBreakdown,
      attendanceSummary: {
        today: formatAttendance(attendanceTodayAgg),
        overall: formatAttendance(attendanceOverallAgg),
      },
      leaveSummary,
      pendingLeaves,
    },
  });
};

module.exports = {
  getDashboardOverview,
};
