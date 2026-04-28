const { Op } = require("sequelize");
const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const { exportUsersToExcel, importUsersFromExcel, validateUserData } = require("../utils/excel");
const { logActivity } = require("../utils/activity-log.helper");
const R = require('../utils/response');
const fs = require("fs");
const path = require("path");

const getAll = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const search = req.query.search ? req.query.search.trim() : null;

    const where = search
      ? {
          [Op.or]: [
            { name: { [Op.like]: `%${search}%` } },
            { email: { [Op.like]: `%${search}%` } },
          ],
        }
      : {};

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ["password"] },
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    return R.paginated(res, { count, rows }, page, limit);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const getOne = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ["password"] },
    });
    if (!user) return R.notFound(res, 'User not found');
    return R.ok(res, user);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const create = async (req, res) => {
  try {
    const { name, email, password, phone, role, status, joinDate } = req.body;
    if (!name || !email || !password) {
      return R.badRequest(res, 'name, email, and password are required');
    }
    if (password.length < 6) {
      return R.badRequest(res, 'Password must be at least 6 characters');
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name, email, password: hashedPassword,
      phone, role, status, joinDate: joinDate || new Date(),
    });
    const { password: _, ...data } = user.toJSON();
    await logActivity({
      type: 'CREATE_USER',
      label: `Created user ${user.name}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { userName: user.name, userEmail: user.email, userRole: user.role },
    });
    return R.created(res, data);
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') return R.conflict(res, 'Email already in use');
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

const update = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return R.notFound(res, 'User not found');

    const { name, email, password, phone, role, status, joinDate } = req.body;
    const updateData = { name, email, phone, role, status, joinDate };

    if (password) {
      if (password.length < 6) {
        return R.badRequest(res, 'Password must be at least 6 characters');
      }
      updateData.password = await bcrypt.hash(password, 10);
    }

    await user.update(updateData);
    const { password: _, ...data } = user.toJSON();
    await logActivity({
      type: 'UPDATE_USER',
      label: `Updated user ${user.name}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { userName: user.name, userEmail: user.email },
    });
    return R.ok(res, data);
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') return R.conflict(res, 'Email already in use');
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

const remove = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return R.notFound(res, 'User not found');
    await user.destroy();
    await logActivity({
      type: 'DELETE_USER',
      label: `Deleted user ${user.name}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { userName: user.name, userEmail: user.email },
    });
    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const updateRole = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return R.notFound(res, 'User not found');

    const { role } = req.body;
    const validRoles = ['Admin', 'Manager', 'Staff'];
    if (!role || !validRoles.includes(role)) {
      return R.badRequest(res, `Role must be one of: ${validRoles.join(', ')}`);
    }

    const previousRole = user.role;
    await user.update({ role });
    await logActivity({
      type: 'UPDATE_USER_ROLE',
      label: `Changed role of ${user.name} from ${previousRole} to ${role}`,
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
      details: { userName: user.name, previousRole, newRole: role },
    });

    const { password: _, ...data } = user.toJSON();
    return R.ok(res, data);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const exportUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ["password"] },
      order: [["createdAt", "DESC"]],
    });

    if (users.length === 0) {
      return R.notFound(res, 'No users found to export');
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").split("T")[0];
    const filename = `users_export_${timestamp}.xlsx`;

    const filepath = exportUsersToExcel(users, filename);

    res.download(filepath, filename, (err) => {
      if (err) {
        console.error("Download error:", err);
      }
      // Clean up file after download
      fs.unlink(filepath, (unlinkErr) => {
        if (unlinkErr) console.error("Cleanup error:", unlinkErr);
      });
    });
  } catch (err) {
    return R.serverError(res, err);
  }
};

const importUsers = async (req, res) => {
  try {
    if (!req.file) {
      return R.badRequest(res, 'No file uploaded');
    }

    if (!req.file.mimetype.includes('spreadsheet') && !req.file.originalname.endsWith('.xlsx')) {
      return R.badRequest(res, 'File must be an Excel file (.xlsx)');
    }

    // Import users from Excel
    const usersData = importUsersFromExcel(req.file.path);

    // Validate data
    const validation = validateUserData(usersData);
    if (!validation.isValid) {
      fs.unlinkSync(req.file.path);
      return R.badRequest(res, 'Validation failed', validation.errors);
    }

    // Check for duplicate emails
    const emails = usersData.map(u => u.email);
    const existingUsers = await User.findAll({
      where: { email: { [Op.in]: emails } },
      attributes: ["email"],
    });

    const existingEmails = existingUsers.map(u => u.email);
    const duplicates = usersData.filter(u => existingEmails.includes(u.email));

    if (duplicates.length > 0) {
      fs.unlinkSync(req.file.path);
      return R.conflict(res, 'Some users already exist');
    }

    // Hash passwords and create users
    const createdUsers = [];
    const errors = [];

    for (let i = 0; i < usersData.length; i++) {
      try {
        const userData = usersData[i];
        const hashedPassword = await bcrypt.hash(
          userData.password || Math.random().toString(36).slice(-10),
          10
        );

        const user = await User.create({
          name: userData.name,
          email: userData.email,
          password: hashedPassword,
        });

        const { password: _, ...userWithoutPassword } = user.toJSON();
        createdUsers.push(userWithoutPassword);
      } catch (userErr) {
        errors.push({
          row: i + 2,
          email: usersData[i].email,
          error: userErr.message,
        });
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    return R.created(res, { message: 'Import completed', created: createdUsers.length, failed: errors.length, data: createdUsers, errors: errors.length > 0 ? errors : undefined });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    return R.serverError(res, err);
  }
};

module.exports = { getAll, getOne, create, update, remove, updateRole, exportUsers, importUsers };
