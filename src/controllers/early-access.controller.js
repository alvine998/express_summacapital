const path = require('path');
const { Op } = require('sequelize');
const EarlyAccess = require('../models/early-access.model');
const EarlyAccessRegistration = require('../models/early-access-registration.model');
const { createImageUpload, deleteFile } = require('../utils/upload');
const { logActivity } = require('../utils/activity-log.helper');
const R = require('../utils/response');

const upload = createImageUpload('early-access', 10);

// GET /early-access (public)
const listPublic = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const where = { status: 'Active' };
    const { count, rows } = await EarlyAccess.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /early-access/:id (public)
const getOnePublic = async (req, res) => {
  try {
    const item = await EarlyAccess.findByPk(req.params.id);
    if (!item) return R.notFound(res, 'Early access item not found');
    return R.ok(res, item);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/early-access (admin)
const listAdmin = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${req.query.search}%` } },
        { location: { [Op.like]: `%${req.query.search}%` } },
      ];
    }

    const { count, rows } = await EarlyAccess.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// POST /office/early-access
const create = async (req, res) => {
  try {
    const { title, description, type, location, area, buildingArea, fieldArea, estimate, projectedEstimate, return: returnRate, deadline, status, coordinates } = req.body;

    if (!title || !location || !estimate || !deadline) {
      return R.badRequest(res, 'title, location, estimate, and deadline are required');
    }

    const images = (req.files || []).map((f) => `uploads/early-access/${path.basename(f.path)}`);

    const item = await EarlyAccess.create({
      title, description, type, location, area, buildingArea, fieldArea,
      estimate, projectedEstimate, return: returnRate,
      deadline, status: status || 'Active', coordinates, images,
    });

    await logActivity({
      type: 'CREATE_EARLY_ACCESS',
      label: `Created early access item ${item.title}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { title: item.title, location: item.location },
    });

    return R.created(res, item);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// PUT /office/early-access/:id
const update = async (req, res) => {
  try {
    const item = await EarlyAccess.findByPk(req.params.id);
    if (!item) return R.notFound(res, 'Early access item not found');

    const { title, description, type, location, area, buildingArea, fieldArea, estimate, projectedEstimate, return: returnRate, deadline, status, coordinates } = req.body;

    let images = item.images || [];
    if (req.files && req.files.length > 0) {
      images.forEach((img) => deleteFile(path.join(process.cwd(), img)));
      images = req.files.map((f) => `uploads/early-access/${path.basename(f.path)}`);
    }

    await item.update({ title, description, type, location, area, buildingArea, fieldArea, estimate, projectedEstimate, return: returnRate, deadline, status, coordinates, images });

    await logActivity({
      type: 'UPDATE_EARLY_ACCESS',
      label: `Updated early access item ${item.title}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { title: item.title },
    });

    return R.ok(res, item);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// DELETE /office/early-access/:id
const remove = async (req, res) => {
  try {
    const item = await EarlyAccess.findByPk(req.params.id);
    if (!item) return R.notFound(res, 'Early access item not found');

    (item.images || []).forEach((img) => deleteFile(path.join(process.cwd(), img)));
    await item.destroy();

    await logActivity({
      type: 'DELETE_EARLY_ACCESS',
      label: `Deleted early access item ${item.title}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { title: item.title },
    });

    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// POST /early-access/:id/register (public)
const register = async (req, res) => {
  try {
    const item = await EarlyAccess.findByPk(req.params.id);
    if (!item) return R.notFound(res, 'Early access item not found');

    const { name, email, phone } = req.body;
    if (!name || !email || !phone) {
      return R.badRequest(res, 'name, email, and phone are required');
    }

    const registration = await EarlyAccessRegistration.create({ earlyAccessId: item.id, name, email, phone });
    return R.created(res, registration, 'Registration submitted successfully');
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// GET /office/early-access/:id/registrations (admin)
const listRegistrations = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const { count, rows } = await EarlyAccessRegistration.findAndCountAll({
      where: { earlyAccessId: req.params.id },
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

module.exports = { upload, listPublic, getOnePublic, listAdmin, create, update, remove, register, listRegistrations };
