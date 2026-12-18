const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'workspace_settings',
    },
    organizationName: {
      type: String,
      trim: true,
      default: 'ABIS Workforce',
      maxlength: [100, 'Organization name cannot exceed 100 characters'],
    },
    organizationSubtitle: {
      type: String,
      trim: true,
      default: 'People Operations',
      maxlength: [100, 'Subtitle cannot exceed 100 characters'],
    },
    companyEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'hr@abisworkforce.com',
    },
    companyPhone: {
      type: String,
      trim: true,
      default: '+1-555-010-0000',
    },
    timezone: {
      type: String,
      trim: true,
      default: 'Asia/Kolkata',
    },
    workStartTime: {
      type: String,
      trim: true,
      default: '09:30',
    },
    workingDays: {
      type: [String],
      default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    adminName: {
      type: String,
      trim: true,
      default: 'Workspace Administrator',
      maxlength: [100, 'Admin name cannot exceed 100 characters'],
    },
    adminRole: {
      type: String,
      trim: true,
      default: 'People Operations Admin',
      maxlength: [100, 'Role cannot exceed 100 characters'],
    },
    adminEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'admin@abisworkforce.com',
    },
    notificationsEnabled: {
      type: Boolean,
      default: true,
    },
    emailAlerts: {
      type: Boolean,
      default: true,
    },
    defaultPageSize: {
      type: Number,
      default: 10,
      min: 5,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Setting', settingSchema);
