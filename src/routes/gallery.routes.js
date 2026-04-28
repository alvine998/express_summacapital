const { Router } = require('express');
const { upload, listPublic, listAdmin, getOne, create, update, remove } = require('../controllers/gallery.controller');
const authMiddleware = require('../utils/auth.middleware');

const router = Router();

// Public route
router.get('/gallery', listPublic);

// Admin routes
router.get('/office/gallery', authMiddleware, listAdmin);
router.get('/office/gallery/:id', authMiddleware, getOne);
router.post('/office/gallery', authMiddleware, upload.array('images', 10), create);
router.put('/office/gallery/:id', authMiddleware, upload.array('images', 10), update);
router.delete('/office/gallery/:id', authMiddleware, remove);

module.exports = router;
