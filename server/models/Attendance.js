const mongoose = require('mongoose');

const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Late'];
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const attendanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Employee is required'],
    },
    date: {
      type: Date,
      required: [true, 'Attendance date is required'],
    },
    checkIn: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => v === '' || TIME_REGEX.test(v),
        message: 'Check-in time must be in HH:mm 24-hour format',
      },
    },
    checkOut: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => v === '' || TIME_REGEX.test(v),
        message: 'Check-out time must be in HH:mm 24-hour format',
      },
    },
    status: {
      type: String,
      required: [true, 'Attendance status is required'],
      enum: {
        values: ATTENDANCE_STATUSES,
        message: `Attendance status must be one of: ${ATTENDANCE_STATUSES.join(', ')}`,
      },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: -1, status: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
module.exports.ATTENDANCE_STATUSES = ATTENDANCE_STATUSES;
