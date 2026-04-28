const { Op, literal } = require('sequelize');
const sequelize = require('../config/db');
const Asset = require('../models/asset.model');
const User = require('../models/user.model');
const Message = require('../models/message.model');
const R = require('../utils/response');

// GET /office/dashboard/stats
const getStats = async (req, res) => {
  try {
    const [activeAssets, registeredUsers, newMessages] = await Promise.all([
      Asset.count({ where: { status: ['Active', 'Upcoming', 'Publish'] } }),
      User.count({ where: { status: 'Aktif' } }),
      Message.count({
        where: {
          timestamp: { [Op.gte]: new Date(new Date() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

    return R.ok(res, { activeAssets, registeredUsers, totalAUM: 'Rp 2T+', newMessages });
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/dashboard/asset-trends
const getAssetTrends = async (req, res) => {
  try {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const labels = [];
    const data = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(months[d.getMonth()]);

      const count = await Asset.count({
        where: {
          createdAt: {
            [Op.lte]: new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59),
          },
        },
      });
      data.push(count);
    }

    return R.ok(res, { labels, data });
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/dashboard/asset-distribution
const getAssetDistribution = async (req, res) => {
  try {
    const statuses = ['Active', 'Upcoming', 'Closed', 'Publish', 'Pending', 'Rejected'];
    const counts = await Promise.all(statuses.map((s) => Asset.count({ where: { status: s } })));

    const result = statuses.reduce((acc, status, i) => {
      if (counts[i] > 0) acc.push({ status, count: counts[i] });
      return acc;
    }, []);

    return R.ok(res, { labels: result.map((r) => r.status), data: result.map((r) => r.count) });
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/dashboard/user-growth
const getUserGrowth = async (req, res) => {
  try {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const labels = [];
    const data = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);

      labels.push(months[d.getMonth()]);

      const count = await User.count({
        where: { createdAt: { [Op.between]: [start, end] } },
      });
      data.push(count);
    }

    return R.ok(res, { labels, data });
  } catch (err) {
    return R.serverError(res, err);
  }
};

module.exports = { getStats, getAssetTrends, getAssetDistribution, getUserGrowth };
