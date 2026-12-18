const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const { EMPLOYMENT_TYPES, EMPLOYEE_STATUSES } = require('../models/Employee');
const Department = require('../models/Department');
const { AppError } = require('../middleware/errorHandler');
const escapeRegex = require('../utils/escapeRegex');

const ALLOWED_SORT_FIELDS = [
  'fullName',
  'employeeId',
  'email',
  'designation',
  'joiningDate',
  'status',
  'employmentType',
  'createdAt',
];

/**
 * @desc    Register a new employee
 * @route   POST /api/employees
 */
const registerEmployee = async (req, res) => {
  const {
    firstName,
    lastName,
    fullName,
    email,
    phone,
    department,
    designation,
    joiningDate,
    employmentType,
    status,
    dateOfBirth,
    gender,
    address,
    emergencyContact,
  } = req.body || {};

  if (phone !== undefined && typeof phone !== 'string') {
    throw new AppError('Phone number must be provided as a string', 400);
  }

  if (!department || !mongoose.Types.ObjectId.isValid(department)) {
    throw new AppError('A valid department ID is required', 400);
  }

  const departmentExists = await Department.exists({ _id: department });
  if (!departmentExists) {
    throw new AppError('Referenced department does not exist', 404);
  }

  if (typeof email === 'string' && email.trim()) {
    const existingEmail = await Employee.findOne({ email: email.trim().toLowerCase() });
    if (existingEmail) {
      throw new AppError(`An employee with email '${email.trim().toLowerCase()}' already exists`, 409);
    }
  }

  const computedFullName =
    typeof fullName === 'string' && fullName.trim()
      ? fullName.trim()
      : [firstName, lastName]
          .filter((v) => typeof v === 'string' && v.trim())
          .map((v) => v.trim())
          .join(' ');

  const payload = {
    firstName,
    lastName,
    fullName: computedFullName,
    email,
    phone,
    department,
    designation,
    employmentType,
  };

  if (joiningDate !== undefined) {
    payload.joiningDate = joiningDate;
  }
  if (status !== undefined) {
    payload.status = status;
  }
  if (dateOfBirth !== undefined && dateOfBirth !== '') {
    payload.dateOfBirth = dateOfBirth;
  }
  if (gender !== undefined) {
    payload.gender = gender;
  }
  if (address !== undefined) {
    payload.address = address;
  }
  if (emergencyContact !== undefined) {
    payload.emergencyContact = emergencyContact;
  }

  const employee = await Employee.create(payload);
  await employee.populate('department', 'name description');

  res.status(201).json({
    success: true,
    message: 'Employee registered successfully',
    data: employee,
  });
};

/**
 * @desc    Get all employees with search, filters, sorting, and server-side pagination
 * @route   GET /api/employees
 */
const getAllEmployees = async (req, res) => {
  const {
    search,
    department,
    status,
    employmentType,
    sortBy = 'createdAt',
    order = 'desc',
    page = '1',
    limit = '10',
  } = req.query;

  const filter = { isDeleted: { $ne: true } };

  // Search by fullName, email, or employeeId
  if (typeof search === 'string' && search.trim()) {
    const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { fullName: searchRegex },
      { email: searchRegex },
      { employeeId: searchRegex },
    ];
  }

  // Filter by department
  if (department !== undefined && department !== '') {
    if (!mongoose.Types.ObjectId.isValid(department)) {
      throw new AppError(`Invalid department filter ID: '${department}'`, 400);
    }
    filter.department = department;
  }

  // Filter by employment status (Active / Inactive)
  if (status !== undefined && status !== '') {
    if (!EMPLOYEE_STATUSES.includes(status)) {
      throw new AppError(
        `Invalid status filter. Must be one of: ${EMPLOYEE_STATUSES.join(', ')}`,
        400
      );
    }
    filter.status = status;
  }

  // Optional filter by employmentType
  if (employmentType !== undefined && employmentType !== '') {
    if (!EMPLOYMENT_TYPES.includes(employmentType)) {
      throw new AppError(
        `Invalid employmentType filter. Must be one of: ${EMPLOYMENT_TYPES.join(', ')}`,
        400
      );
    }
    filter.employmentType = employmentType;
  }

  // Validate sorting
  if (!ALLOWED_SORT_FIELDS.includes(sortBy)) {
    throw new AppError(
      `Invalid sortBy field '${sortBy}'. Allowed fields: ${ALLOWED_SORT_FIELDS.join(', ')}`,
      400
    );
  }

  const normalizedOrder = String(order).toLowerCase();
  if (!['asc', 'desc'].includes(normalizedOrder)) {
    throw new AppError("Invalid sort order. Must be 'asc' or 'desc'", 400);
  }
  const sortDirection = normalizedOrder === 'asc' ? 1 : -1;

  // Validate pagination
  const pageNum = Number.parseInt(page, 10);
  const requestedLimit = Number.parseInt(limit, 10);

  if (Number.isNaN(pageNum) || pageNum < 1) {
    throw new AppError('Query parameter page must be a positive integer', 400);
  }
  if (Number.isNaN(requestedLimit) || requestedLimit < 1) {
    throw new AppError('Query parameter limit must be a positive integer', 400);
  }

  const limitNum = Math.min(requestedLimit, 100);
  const skip = (pageNum - 1) * limitNum;

  const [employees, total] = await Promise.all([
    Employee.find(filter)
      .populate('department', 'name description')
      .sort({ [sortBy]: sortDirection, _id: sortDirection })
      .skip(skip)
      .limit(limitNum),
    Employee.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limitNum) || 0;

  res.status(200).json({
    success: true,
    data: employees,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages,
      hasNextPage: pageNum < totalPages,
      hasPrevPage: pageNum > 1 && totalPages > 0,
    },
  });
};

/**
 * @desc    Get a single non-deleted employee by ID
 * @route   GET /api/employees/:id
 */
const getEmployeeById = async (req, res) => {
  const employee = await Employee.findOne({
    _id: req.params.id,
    isDeleted: { $ne: true },
  }).populate('department', 'name description');

  if (!employee) {
    throw new AppError('Employee not found', 404);
  }

  res.status(200).json({
    success: true,
    data: employee,
  });
};

/**
 * @desc    Update employee details
 * @route   PUT /api/employees/:id
 */
const updateEmployee = async (req, res) => {
  const { id } = req.params;

  const existingEmployee = await Employee.findOne({
    _id: id,
    isDeleted: { $ne: true },
  });

  if (!existingEmployee) {
    throw new AppError('Employee not found', 404);
  }

  const body = req.body || {};

  if (
    body.employeeId !== undefined &&
    body.employeeId !== existingEmployee.employeeId
  ) {
    throw new AppError('Employee ID is auto-generated and cannot be modified', 400);
  }

  const allowedFields = [
    'firstName',
    'lastName',
    'fullName',
    'email',
    'phone',
    'department',
    'designation',
    'joiningDate',
    'employmentType',
    'status',
    'dateOfBirth',
    'gender',
    'address',
    'emergencyContact',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updates[field] = body[field];
    }
  }

  if (updates.dateOfBirth === '') {
    updates.dateOfBirth = null;
  }

  // Keep fullName synchronized when firstName/lastName are edited from the form
  if (!updates.fullName && (updates.firstName !== undefined || updates.lastName !== undefined)) {
    const nextFirst =
      updates.firstName !== undefined ? String(updates.firstName).trim() : existingEmployee.firstName;
    const nextLast =
      updates.lastName !== undefined ? String(updates.lastName).trim() : existingEmployee.lastName;
    const combined = [nextFirst, nextLast].filter(Boolean).join(' ').trim();
    if (combined) {
      updates.fullName = combined;
    }
  } else if (updates.fullName && updates.firstName === undefined && updates.lastName === undefined) {
    const parts = String(updates.fullName).trim().split(/\s+/);
    updates.firstName = parts[0] || '';
    updates.lastName = parts.slice(1).join(' ');
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields provided for update', 400);
  }

  if (updates.phone !== undefined && typeof updates.phone !== 'string') {
    throw new AppError('Phone number must be provided as a string', 400);
  }

  if (updates.department !== undefined) {
    if (!mongoose.Types.ObjectId.isValid(updates.department)) {
      throw new AppError('Invalid department ID', 400);
    }
    const departmentExists = await Department.exists({ _id: updates.department });
    if (!departmentExists) {
      throw new AppError('Referenced department does not exist', 404);
    }
  }

  if (typeof updates.email === 'string' && updates.email.trim()) {
    const normalizedEmail = updates.email.trim().toLowerCase();
    const duplicateEmail = await Employee.findOne({
      _id: { $ne: id },
      email: normalizedEmail,
    });
    if (duplicateEmail) {
      throw new AppError(`An employee with email '${normalizedEmail}' already exists`, 409);
    }
  }

  const updatedEmployee = await Employee.findByIdAndUpdate(id, updates, {
    returnDocument: 'after',
    runValidators: true,
  }).populate('department', 'name description');

  res.status(200).json({
    success: true,
    message: 'Employee updated successfully',
    data: updatedEmployee,
  });
};

/**
 * @desc    Update an employee's employment status (Active / Inactive)
 * @route   PATCH /api/employees/:id/status
 */
const updateEmployeeStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!status || !EMPLOYEE_STATUSES.includes(status)) {
    throw new AppError(
      `Status is required and must be one of: ${EMPLOYEE_STATUSES.join(', ')}`,
      400
    );
  }

  const updatedEmployee = await Employee.findOneAndUpdate(
    { _id: id, isDeleted: { $ne: true } },
    { status },
    { returnDocument: 'after', runValidators: true }
  ).populate('department', 'name description');

  if (!updatedEmployee) {
    throw new AppError('Employee not found', 404);
  }

  res.status(200).json({
    success: true,
    message: `Employee status updated to '${status}'`,
    data: updatedEmployee,
  });
};

/**
 * @desc    Soft delete an employee
 * @route   DELETE /api/employees/:id
 */
const softDeleteEmployee = async (req, res) => {
  const { id } = req.params;

  const employee = await Employee.findOneAndUpdate(
    { _id: id, isDeleted: { $ne: true } },
    {
      isDeleted: true,
      deletedAt: new Date(),
      status: 'Inactive',
    },
    { returnDocument: 'after' }
  );

  if (!employee) {
    throw new AppError('Employee not found or already deleted', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Employee soft-deleted successfully',
    data: {
      _id: employee._id,
      employeeId: employee.employeeId,
      isDeleted: employee.isDeleted,
      deletedAt: employee.deletedAt,
    },
  });
};

module.exports = {
  registerEmployee,
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  updateEmployeeStatus,
  softDeleteEmployee,
};
