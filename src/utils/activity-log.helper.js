const ActivityLog = require('../models/activity-log.model');

const logActivity = async ({ type, label, user, userId, ipAddress, details }) => {
  try {
    await ActivityLog.create({
      type,
      label,
      user: user || 'system',
      userId: userId || null,
      ipAddress: ipAddress || null,
      details: details || {},
    });
  } catch (err) {
    console.error('Failed to log activity:', err.message);
  }
};

module.exports = { logActivity };
