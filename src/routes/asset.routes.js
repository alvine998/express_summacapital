const { Router } = require('express');
const { upload, listPublic, getOnePublic, listAdmin, create, update, remove, updateStatus } = require('../controllers/asset.controller');
const authMiddleware = require('../utils/auth.middleware');

const router = Router();

// Public routes
router.get('/assets', listPublic);
router.get('/assets/:id', getOnePublic);

// Admin routes
router.get('/office/assets', authMiddleware, listAdmin);
router.post('/office/assets', authMiddleware, upload.array('images', 10), create);
router.put('/office/assets/:id', authMiddleware, upload.array('images', 10), update);
router.delete('/office/assets/:id', authMiddleware, remove);
router.patch('/office/assets/:id/status', authMiddleware, updateStatus);

module.exports = router;
