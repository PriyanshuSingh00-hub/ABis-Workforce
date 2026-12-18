const mongoose = require('mongoose');
const Department = require('../models/Department');
const Employee = require('../models/Employee');
const { AppError } = require('../middleware/errorHandler');
const escapeRegex = require('../utils/escapeRegex');

/**
 * Shared aggregation stages to attach non-deleted employeeCount to department documents.
 */
const departmentCountStages = [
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
        { $count: 'count' },
      ],
      as: 'employeeStats',
    },
  },
  {
    $addFields: {
      employeeCount: {
        $ifNull: [{ $arrayElemAt: ['$employeeStats.count', 0] }, 0],
      },
    },
  },
  {
    $project: {
      employeeStats: 0,
    },
  },
];

/**
 * @desc    Add a new department
 * @route   POST /api/departments
 */
const createDepartment = async (req, res) => {
  const { name, description, departmentHead, status, createdDate } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    throw new AppError('Department name is required', 400);
  }

  const trimmedName = name.trim();

  const existing = await Department.findOne({
    name: { $regex: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i') },
  });

  if (existing) {
    throw new AppError(`Department '${existing.name}' already exists`, 409);
  }

  const departmentData = {
    name: trimmedName,
    description: typeof description === 'string' ? description.trim() : '',
    departmentHead: typeof departmentHead === 'string' ? departmentHead.trim() : '',
  };

  if (status !== undefined) {
    departmentData.status = status;
  }

  if (createdDate !== undefined) {
    departmentData.createdDate = createdDate;
  }

  const department = await Department.create(departmentData);

  res.status(201).json({
    success: true,
    message: 'Department created successfully',
    data: {
      ...department.toObject(),
      employeeCount: 0,
    },
  });
};

/**
 * @desc    Get all departments with non-deleted employee counts
 * @route   GET /api/departments
 */
const getAllDepartments = async (req, res) => {
  const departments = await Department.aggregate([
    ...departmentCountStages,
    { $sort: { createdDate: -1, _id: -1 } },
  ]);

  res.status(200).json({
    success: true,
    count: departments.length,
    data: departments,
  });
};

/**
 * @desc    Get a single department by ID with its employee count
 * @route   GET /api/departments/:id
 */
const getDepartmentById = async (req, res) => {
  const { id } = req.params;

  const results = await Department.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(id) } },
    ...departmentCountStages,
  ]);

  if (!results.length) {
    throw new AppError('Department not found', 404);
  }

  res.status(200).json({
    success: true,
    data: results[0],
  });
};

/**
 * @desc    Update a department
 * @route   PUT /api/departments/:id
 */
const updateDepartment = async (req, res) => {
  const { id } = req.params;
  const { name, description, departmentHead, status, createdDate } = req.body || {};

  const updates = {};

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new AppError('Department name cannot be empty', 400);
    }
    const trimmedName = name.trim();
    const duplicate = await Department.findOne({
      _id: { $ne: id },
      name: { $regex: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i') },
    });
    if (duplicate) {
      throw new AppError(`Department '${duplicate.name}' already exists`, 409);
    }
    updates.name = trimmedName;
  }

  if (description !== undefined) {
    if (typeof description !== 'string') {
      throw new AppError('Description must be a string', 400);
    }
    updates.description = description.trim();
  }

  if (departmentHead !== undefined) {
    if (typeof departmentHead !== 'string') {
      throw new AppError('Department head must be a string', 400);
    }
    updates.departmentHead = departmentHead.trim();
  }

  if (status !== undefined) {
    updates.status = status;
  }

  if (createdDate !== undefined) {
    updates.createdDate = createdDate;
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields provided for update', 400);
  }

  const department = await Department.findByIdAndUpdate(id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (!department) {
    throw new AppError('Department not found', 404);
  }

  const employeeCount = await Employee.countDocuments({
    department: id,
    isDeleted: { $ne: true },
  });

  res.status(200).json({
    success: true,
    message: 'Department updated successfully',
    data: {
      ...department.toObject(),
      employeeCount,
    },
  });
};

/**
 * @desc    Delete a department (blocked if non-deleted employees belong to it)
 * @route   DELETE /api/departments/:id
 */
const deleteDepartment = async (req, res) => {
  const { id } = req.params;

  const department = await Department.findById(id);
  if (!department) {
    throw new AppError('Department not found', 404);
  }

  const activeEmployeeCount = await Employee.countDocuments({
    department: id,
    isDeleted: { $ne: true },
  });

  if (activeEmployeeCount > 0) {
    throw new AppError(
      `Cannot delete department '${department.name}' because ${activeEmployeeCount} employee(s) currently belong to it`,
      409
    );
  }

  await Department.findByIdAndDelete(id);

  res.status(200).json({
    success: true,
    message: 'Department deleted successfully',
  });
};

module.exports = {
  createDepartment,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
};
