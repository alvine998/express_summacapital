const path = require('path');
const { Op } = require('sequelize');
const Article = require('../models/article.model');
const { createImageUpload, deleteFile } = require('../utils/upload');
const { logActivity } = require('../utils/activity-log.helper');
const R = require('../utils/response');

const upload = createImageUpload('articles', 10);

// GET /articles (public - published only)
const listPublic = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const where = { status: 'Published' };
    if (req.query.category) where.category = req.query.category;
    if (req.query.search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${req.query.search}%` } },
        { excerpt: { [Op.like]: `%${req.query.search}%` } },
      ];
    }

    const { count, rows } = await Article.findAndCountAll({
      where,
      attributes: { exclude: ['content'] },
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /articles/:id (public - increments views)
const getOnePublic = async (req, res) => {
  try {
    const article = await Article.findOne({ where: { id: req.params.id, status: 'Published' } });
    if (!article) return R.notFound(res, 'Article not found');

    await article.increment('views');
    return R.ok(res, article);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /office/articles (admin - all including drafts)
const listAdmin = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const where = {};
    if (req.query.status) where.status = req.query.status;
    if (req.query.category) where.category = req.query.category;
    if (req.query.search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${req.query.search}%` } },
        { author: { [Op.like]: `%${req.query.search}%` } },
      ];
    }

    const { count, rows } = await Article.findAndCountAll({
      where,
      attributes: { exclude: ['content'] },
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });
    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// POST /office/articles
const create = async (req, res) => {
  try {
    const { title, excerpt, content, category, author, status, tags, readTime } = req.body;

    if (!title || !excerpt || !content || !category || !author) {
      return R.badRequest(res, 'title, excerpt, content, category, and author are required');
    }

    const image = req.file ? `uploads/articles/${path.basename(req.file.path)}` : null;

    const article = await Article.create({ title, excerpt, content, category, author, status: status || 'Draft', tags, readTime, image });

    await logActivity({
      type: 'CREATE_ARTICLE',
      label: `Created article "${article.title}"`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { articleTitle: article.title, category: article.category },
    });

    return R.created(res, article);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// PUT /office/articles/:id
const update = async (req, res) => {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return R.notFound(res, 'Article not found');

    const { title, excerpt, content, category, author, status, tags, readTime } = req.body;

    let image = article.image;
    if (req.file) {
      if (image) deleteFile(path.join(process.cwd(), image));
      image = `uploads/articles/${path.basename(req.file.path)}`;
    }

    await article.update({ title, excerpt, content, category, author, status, tags, readTime, image });

    await logActivity({
      type: 'UPDATE_ARTICLE',
      label: `Updated article "${article.title}"`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { articleTitle: article.title },
    });

    return R.ok(res, article);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

// DELETE /office/articles/:id
const remove = async (req, res) => {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return R.notFound(res, 'Article not found');

    if (article.image) deleteFile(path.join(process.cwd(), article.image));
    await article.destroy();

    await logActivity({
      type: 'DELETE_ARTICLE',
      label: `Deleted article "${article.title}"`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { articleTitle: article.title },
    });

    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// PATCH /office/articles/:id/status
const updateStatus = async (req, res) => {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return R.notFound(res, 'Article not found');

    const newStatus = article.status === 'Published' ? 'Draft' : 'Published';
    await article.update({ status: newStatus });
    return R.ok(res, article);
  } catch (err) {
    return R.serverError(res, err);
  }
};

module.exports = { upload, listPublic, getOnePublic, listAdmin, create, update, remove, updateStatus };
