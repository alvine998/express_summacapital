const { Router } = require('express');
const { upload, listPublic, getOnePublic, listAdmin, create, update, remove, register, listRegistrations } = require('../controllers/early-access.controller');
const authMiddleware = require('../utils/auth.middleware');

const router = Router();

// Public routes
router.get('/early-access', listPublic);
router.get('/early-access/:id', getOnePublic);
router.post('/early-access/:id/register', register);

// Admin routes
router.get('/office/early-access', authMiddleware, listAdmin);
router.post('/office/early-access', authMiddleware, upload.array('images', 10), create);
router.put('/office/early-access/:id', authMiddleware, upload.array('images', 10), update);
router.delete('/office/early-access/:id', authMiddleware, remove);
router.get('/office/early-access/:id/registrations', authMiddleware, listRegistrations);

module.exports = router;
