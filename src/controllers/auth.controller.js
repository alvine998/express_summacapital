const crypto = require("crypto");
const bcryptjs = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const Otp = require("../models/otp.model");
const { sendOtpEmail, sendPasswordResetEmail } = require("../utils/email");
const { logActivity } = require("../utils/activity-log.helper");const R = require('../utils/response');
const generateOtp = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

// POST /auth/login
const login = async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      return R.badRequest(res, 'Email and password are required');
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return R.unauthorized(res, 'Invalid email or password');
    }

    if (user.status === 'Nonaktif') {
      return R.forbidden(res, 'Account is inactive');
    }

    const isPasswordValid = await bcryptjs.compare(password, user.password);
    if (!isPasswordValid) {
      return R.unauthorized(res, 'Invalid email or password');
    }

    const expiresIn = rememberMe ? "30d" : "7d";
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn },
    );

    await logActivity({
      type: "LOGIN",
      label: "User logged in",
      user: user.name,
      userId: user.id,
      ipAddress: req.ip,
    });

    return R.ok(res, {
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    return R.serverError(res, err);
  }
};

// POST /auth/logout
const logout = async (req, res) => {
  try {
    if (req.user) {
      await logActivity({
        type: "LOGOUT",
        label: "User logged out",
        user: req.user.name,
        userId: req.user.id,
        ipAddress: req.ip,
      });
    }
    return R.ok(res, null, 'Logged out successfully');
  } catch (err) {
    return R.serverError(res, err);
  }
};

// GET /auth/me
const me = async (req, res) => {
  try {
    return R.ok(res, req.user);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// POST /auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return R.badRequest(res, 'Email is required');
    }

    const user = await User.findOne({ where: { email } });
    // Always respond with success to prevent email enumeration
    if (!user) {
      return R.ok(res, null, 'If that email exists, a reset link has been sent');
    }

    const resetToken = crypto.randomUUID();
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await user.update({ resetToken, resetTokenExpiry });

    const emailSent = await sendPasswordResetEmail(email, resetToken);
    if (!emailSent) {
      return R.serverError(res, new Error('Failed to send reset email'));
    }

    return R.ok(res, null, 'If that email exists, a reset link has been sent');
  } catch (err) {
    return R.serverError(res, err);
  }
};

// POST /auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body;

    if (!token || !password || !confirmPassword) {
      return R.badRequest(res, 'Token, password, and confirmPassword are required');
    }

    if (password !== confirmPassword) {
      return R.badRequest(res, 'Passwords do not match');
    }

    if (password.length < 6) {
      return R.badRequest(res, 'Password must be at least 6 characters');
    }

    const user = await User.findOne({ where: { resetToken: token } });
    if (!user || !user.resetTokenExpiry || new Date() > new Date(user.resetTokenExpiry)) {
      return R.badRequest(res, 'Invalid or expired reset token');
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    await user.update({ password: hashedPassword, resetToken: null, resetTokenExpiry: null });

    return R.ok(res, null, 'Password reset successfully');
  } catch (err) {
    return R.serverError(res, err);
  }
};

// Legacy OTP-based routes (kept for backward compatibility)
const register = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      return R.badRequest(res, 'All fields are required');
    }

    if (password !== confirmPassword) {
      return R.badRequest(res, 'Passwords do not match');
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return R.conflict(res, 'Email already registered');
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );
    const { password: _, ...data } = user.toJSON();
    return R.created(res, { user: data, token });
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

const sendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return R.badRequest(res, 'Email is required');

    const code = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await Otp.create({ email, code, expiresAt });

    const emailSent = await sendOtpEmail(email, code);
    if (!emailSent) return R.serverError(res, new Error('Failed to send OTP email'));

    return R.ok(res, null, 'OTP sent to email');
  } catch (err) {
    return R.serverError(res, err);
  }
};

const verifyOtp = async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return R.badRequest(res, 'Email and code are required');

    const otp = await Otp.findOne({ where: { email, code, isUsed: false }, raw: true });
    if (!otp) return R.badRequest(res, 'Invalid or expired OTP code');
    if (new Date() > new Date(otp.expiresAt)) return R.badRequest(res, 'OTP code expired');

    await Otp.update({ isUsed: true }, { where: { id: otp.id } });
    return R.ok(res, null, 'OTP verified successfully');
  } catch (err) {
    return R.serverError(res, err);
  }
};

module.exports = {
  login,
  logout,
  me,
  forgotPassword,
  resetPassword,
  register,
  sendOtp,
  verifyOtp,
};
