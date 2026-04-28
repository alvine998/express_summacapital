const { Op } = require('sequelize');
const Message = require('../models/message.model');
const { logActivity } = require('../utils/activity-log.helper');
const R = require('../utils/response');

// POST /messages (public)
const submit = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return R.badRequest(res, 'name, email, subject, and message are required');
    }

    const msg = await Message.create({ name, email, phone, subject, message });
    return R.created(res, msg, 'Your message has been sent successfully');
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// GET /office/messages (admin)
const list = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const where = {};
    if (req.query.subject) where.subject = req.query.subject;
    if (req.query.search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${req.query.search}%` } },
        { email: { [Op.like]: `%${req.query.search}%` } },
        { subject: { [Op.like]: `%${req.query.search}%` } },
      ];
    }

    const { count, rows } = await Message.findAndCountAll({ where, limit, offset, order: [['timestamp', 'DESC']] });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/messages/:id (admin)
const getOne = async (req, res) => {
  try {
    const msg = await Message.findByPk(req.params.id);
    if (!msg) return R.notFound(res, 'Message not found');

    await logActivity({
      type: 'VIEW_MESSAGE',
      label: `Viewed message from ${msg.name}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { from: msg.name, email: msg.email, subject: msg.subject },
    });

    return R.ok(res, msg);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// DELETE /office/messages/:id (admin)
const remove = async (req, res) => {
  try {
    const msg = await Message.findByPk(req.params.id);
    if (!msg) return R.notFound(res, 'Message not found');

    await msg.destroy();

    await logActivity({
      type: 'DELETE_MESSAGE',
      label: `Deleted message from ${msg.name}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { from: msg.name, email: msg.email, subject: msg.subject },
    });

    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

module.exports = { submit, list, getOne, remove };
