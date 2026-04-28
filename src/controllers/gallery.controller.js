const path = require('path');
const { Op } = require('sequelize');
const Gallery = require('../models/gallery.model');
const { createImageUpload, deleteFile } = require('../utils/upload');
const { logActivity } = require('../utils/activity-log.helper');
const R = require('../utils/response');

const upload = createImageUpload('gallery', 10);

// GET /gallery (public)
const listPublic = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const where = {};
    if (req.query.category) where.category = req.query.category;

    const { count, rows } = await Gallery.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/gallery (admin)
const listAdmin = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const where = {};
    if (req.query.search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${req.query.search}%` } },
        { category: { [Op.like]: `%${req.query.search}%` } },
      ];
    }

    const { count, rows } = await Gallery.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/gallery/:id
const getOne = async (req, res) => {
  try {
    const gallery = await Gallery.findByPk(req.params.id);
    if (!gallery) return R.notFound(res, 'Gallery item not found');
    return R.ok(res, gallery);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// POST /office/gallery
const create = async (req, res) => {
  try {
    const { title, category } = req.body;

    if (!title || !category) {
      return R.badRequest(res, 'title and category are required');
    }
    if (!req.files || req.files.length === 0) {
      return R.badRequest(res, 'At least one image is required');
    }

    const images = req.files.map((f) => `uploads/gallery/${path.basename(f.path)}`);
    const totalSize = req.files.reduce((sum, f) => sum + f.size, 0) / (1024 * 1024); // MB

    const gallery = await Gallery.create({ title, category, images, totalSize });

    await logActivity({
      type: 'UPLOAD_GALLERY',
      label: `Uploaded gallery "${gallery.title}"`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { title: gallery.title, category: gallery.category, imageCount: images.length },
    });

    return R.created(res, gallery);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// PUT /office/gallery/:id
const update = async (req, res) => {
  try {
    const gallery = await Gallery.findByPk(req.params.id);
    if (!gallery) return R.notFound(res, 'Gallery item not found');

    const { title, category } = req.body;

    let images = gallery.images || [];
    let totalSize = gallery.totalSize || 0;

    if (req.files && req.files.length > 0) {
      images.forEach((img) => deleteFile(path.join(process.cwd(), img)));
      images = req.files.map((f) => `uploads/gallery/${path.basename(f.path)}`);
      totalSize = req.files.reduce((sum, f) => sum + f.size, 0) / (1024 * 1024);
    }

    await gallery.update({ title, category, images, totalSize });
    return R.ok(res, gallery);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// DELETE /office/gallery/:id
const remove = async (req, res) => {
  try {
    const gallery = await Gallery.findByPk(req.params.id);
    if (!gallery) return R.notFound(res, 'Gallery item not found');

    (gallery.images || []).forEach((img) => deleteFile(path.join(process.cwd(), img)));
    await gallery.destroy();

    await logActivity({
      type: 'DELETE_GALLERY',
      label: `Deleted gallery "${gallery.title}"`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { title: gallery.title },
    });

    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

module.exports = { upload, listPublic, listAdmin, getOne, create, update, remove };
