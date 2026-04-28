const { Router } = require('express');
const { login, logout, me, forgotPassword, resetPassword, register, sendOtp, verifyOtp } = require('../controllers/auth.controller');
const authMiddleware = require('../utils/auth.middleware');

const router = Router();

// CMS auth routes (per requirements)
router.post('/login', login);
router.post('/logout', authMiddleware, logout);
router.get('/me', authMiddleware, me);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
