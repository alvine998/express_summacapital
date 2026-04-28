const { Op } = require('sequelize');
const ActivityLog = require('../models/activity-log.model');
const R = require('../utils/response');

// GET /office/activity-log
const list = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const where = {};

    if (req.query.type) where.type = req.query.type;
    if (req.query.user) where.user = { [Op.like]: `%${req.query.user}%` };

    if (req.query.date) {
      const now = new Date();
      if (req.query.date === 'today') {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        where.timestamp = { [Op.gte]: start };
      } else if (req.query.date === 'week') {
        const start = new Date(now - 7 * 24 * 60 * 60 * 1000);
        where.timestamp = { [Op.gte]: start };
      } else if (req.query.date === 'month') {
        const start = new Date(now - 30 * 24 * 60 * 60 * 1000);
        where.timestamp = { [Op.gte]: start };
      }
    }

    if (req.query.search) {
      const searchLike = { [Op.like]: `%${req.query.search}%` };
      where[Op.or] = [{ label: searchLike }, { user: searchLike }];
    }

    const { count, rows } = await ActivityLog.findAndCountAll({ where, limit, offset, order: [['timestamp', 'DESC']] });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// DELETE /office/activity-log (clear all)
const clear = async (req, res) => {
  try {
    await ActivityLog.destroy({ where: {}, truncate: true });
    return R.ok(res, null, 'Activity log cleared');
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/activity-log/export
const exportLog = async (req, res) => {
  try {
    const logs = await ActivityLog.findAll({ order: [['timestamp', 'DESC']] });

    const format = req.query.format === 'json' ? 'json' : 'csv';

    if (format === 'json') {
      res.setHeader('Content-Disposition', 'attachment; filename=activity-log.json');
      res.setHeader('Content-Type', 'application/json');
      return res.send(JSON.stringify(logs, null, 2));
    }

    // CSV export
    const headers = ['id', 'type', 'label', 'user', 'userId', 'timestamp', 'ipAddress', 'details'];
    const csvRows = [
      headers.join(','),
      ...logs.map((log) =>
        headers.map((h) => {
          const val = h === 'details' ? JSON.stringify(log[h] || {}) : (log[h] ?? '');
          return `"${String(val).replace(/"/g, '""')}"`;
        }).join(',')
      ),
    ];

    res.setHeader('Content-Disposition', 'attachment; filename=activity-log.csv');
    res.setHeader('Content-Type', 'text/csv');
    res.send(csvRows.join('\n'));
  } catch (err) {
    return R.serverError(res, err);
  }
};

module.exports = { list, clear, exportLog };
