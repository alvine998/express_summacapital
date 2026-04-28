const path = require('path');
const { Op } = require('sequelize');
const Asset = require('../models/asset.model');
const { createImageUpload, getFileUrl, deleteFile } = require('../utils/upload');
const { logActivity } = require('../utils/activity-log.helper');
const R = require('../utils/response');

const upload = createImageUpload('assets', 10);

// Helper to map file paths to URLs
const mapImages = (req, images) =>
  (images || []).map((img) => `${req.protocol}://${req.get('host')}/${img.replace(/\\/g, '/')}`);

// GET /assets (public - show Published/Active/Upcoming/Closed assets)
const listPublic = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const where = { status: ['Active', 'Upcoming', 'Closed', 'Publish'] };
    if (req.query.type) where.type = req.query.type;
    if (req.query.location) where.location = { [Op.like]: `%${req.query.location}%` };

    const { count, rows } = await Asset.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /assets/:id (public)
const getOnePublic = async (req, res) => {
  try {
    const asset = await Asset.findByPk(req.params.id);
    if (!asset) return R.notFound(res, 'Asset not found');
    return R.ok(res, asset);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/assets (admin - all assets)
const listAdmin = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.type) where.type = req.query.type;
    if (req.query.search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${req.query.search}%` } },
        { location: { [Op.like]: `%${req.query.search}%` } },
      ];
    }

    const { count, rows } = await Asset.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// POST /office/assets
const create = async (req, res) => {
  try {
    const { title, type, description, openingPrice, estimate, deadline, status, badge, location, coordinates, fieldArea, buildingArea, area } = req.body;

    if (!title || !type || !estimate || !deadline || !location) {
      return R.badRequest(res, 'title, type, estimate, deadline, and location are required');
    }

    const images = (req.files || []).map((f) => `uploads/assets/${path.basename(f.path)}`);

    const asset = await Asset.create({
      title, type, description, openingPrice, estimate, deadline,
      status: status || 'Pending', badge, location, coordinates,
      fieldArea, buildingArea, area, images,
    });

    await logActivity({
      type: 'CREATE_ASSET',
      label: `Created asset ${asset.title}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { assetTitle: asset.title, assetType: asset.type, assetLocation: asset.location, assetEstimate: asset.estimate },
    });

    return R.created(res, asset);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// PUT /office/assets/:id
const update = async (req, res) => {
  try {
    const asset = await Asset.findByPk(req.params.id);
    if (!asset) return R.notFound(res, 'Asset not found');

    const { title, type, description, openingPrice, estimate, deadline, status, badge, location, coordinates, fieldArea, buildingArea, area } = req.body;

    let images = asset.images || [];
    if (req.files && req.files.length > 0) {
      // Delete old images
      images.forEach((img) => deleteFile(path.join(process.cwd(), img)));
      images = req.files.map((f) => `uploads/assets/${path.basename(f.path)}`);
    }

    await asset.update({ title, type, description, openingPrice, estimate, deadline, status, badge, location, coordinates, fieldArea, buildingArea, area, images });

    await logActivity({
      type: 'UPDATE_ASSET',
      label: `Updated asset ${asset.title}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { assetTitle: asset.title },
    });

    return R.ok(res, asset);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// DELETE /office/assets/:id
const remove = async (req, res) => {
  try {
    const asset = await Asset.findByPk(req.params.id);
    if (!asset) return R.notFound(res, 'Asset not found');

    (asset.images || []).forEach((img) => deleteFile(path.join(process.cwd(), img)));
    await asset.destroy();

    await logActivity({
      type: 'DELETE_ASSET',
      label: `Deleted asset ${asset.title}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { assetTitle: asset.title },
    });

    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// PATCH /office/assets/:id/status
const updateStatus = async (req, res) => {
  try {
    const asset = await Asset.findByPk(req.params.id);
    if (!asset) return R.notFound(res, 'Asset not found');

    const { status } = req.body;
    if (!status) return R.badRequest(res, 'status is required');

    await asset.update({ status });

    const activityType = status === 'Publish' ? 'PUBLISH_ASSET' : status === 'Closed' ? 'ARCHIVE_ASSET' : 'UPDATE_ASSET';
    await logActivity({
      type: activityType,
      label: `Changed status of ${asset.title} to ${status}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { assetTitle: asset.title, newStatus: status },
    });

    return R.ok(res, asset);
  } catch (err) {
    return R.serverError(res, err);
  }
};

module.exports = { upload, listPublic, getOnePublic, listAdmin, create, update, remove, updateStatus };
