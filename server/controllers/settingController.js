const Setting = require('../models/Setting');
const { AppError } = require('../middleware/errorHandler');

const ALLOWED_SETTING_FIELDS = [
  'organizationName',
  'organizationSubtitle',
  'companyEmail',
  'companyPhone',
  'timezone',
  'workStartTime',
  'workingDays',
  'adminName',
  'adminRole',
  'adminEmail',
  'notificationsEnabled',
  'emailAlerts',
  'defaultPageSize',
];

/**
 * @desc    Get workspace settings (creates default settings doc if absent)
 * @route   GET /api/settings
 */
const getSettings = async (req, res) => {
  let settings = await Setting.findOne({ key: 'workspace_settings' });
  if (!settings) {
    settings = await Setting.create({ key: 'workspace_settings' });
  }

  res.status(200).json({
    success: true,
    data: settings,
  });
};

/**
 * @desc    Update workspace settings
 * @route   PUT /api/settings
 */
const updateSettings = async (req, res) => {
  const body = req.body || {};
  const updates = {};

  for (const field of ALLOWED_SETTING_FIELDS) {
    if (body[field] !== undefined) {
      updates[field] = body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid settings fields provided for update', 400);
  }

  const settings = await Setting.findOneAndUpdate(
    { key: 'workspace_settings' },
    { $set: updates },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Settings updated successfully',
    data: settings,
  });
};

module.exports = {
  getSettings,
  updateSettings,
};
