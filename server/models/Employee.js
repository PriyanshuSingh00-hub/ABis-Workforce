const mongoose = require('mongoose');
const Counter = require('./Counter');

const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Intern', 'Contract'];
const EMPLOYEE_STATUSES = ['Active', 'Inactive'];

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      unique: true,
      immutable: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters long'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      validate: {
        validator: (value) => {
          if (typeof value !== 'string') return false;
          const digits = value.replace(/\D/g, '');
          return /^[+]?[\d\s()-]{7,20}$/.test(value) && digits.length >= 7 && digits.length <= 15;
        },
        message:
          'Please provide a valid phone number containing 7 to 15 digits (digits, spaces, +, -, () allowed)',
      },
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    designation: {
      type: String,
      required: [true, 'Designation is required'],
      trim: true,
      minlength: [2, 'Designation must be at least 2 characters long'],
      maxlength: [100, 'Designation cannot exceed 100 characters'],
    },
    joiningDate: {
      type: Date,
      required: [true, 'Joining date is required'],
      default: Date.now,
    },
    employmentType: {
      type: String,
      required: [true, 'Employment type is required'],
      enum: {
        values: EMPLOYMENT_TYPES,
        message: `Employment type must be one of: ${EMPLOYMENT_TYPES.join(', ')}`,
      },
    },
    status: {
      type: String,
      enum: {
        values: EMPLOYEE_STATUSES,
        message: `Status must be one of: ${EMPLOYEE_STATUSES.join(', ')}`,
      },
      default: 'Active',
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

employeeSchema.index({ isDeleted: 1, department: 1, status: 1 });
employeeSchema.index({ isDeleted: 1, createdAt: -1 });

/**
 * Automatically assigns an atomic sequential ID (ABIS-0001, ABIS-0002, ...)
 * when creating a new employee.
 */
employeeSchema.pre('save', async function () {
  if (this.isNew && !this.employeeId) {
    const counter = await Counter.findOneAndUpdate(
      { _id: 'employeeId' },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after' }
    );
    this.employeeId = `ABIS-${String(counter.seq).padStart(4, '0')}`;
  }
});

module.exports = mongoose.model('Employee', employeeSchema);
module.exports.EMPLOYMENT_TYPES = EMPLOYMENT_TYPES;
module.exports.EMPLOYEE_STATUSES = EMPLOYEE_STATUSES;
