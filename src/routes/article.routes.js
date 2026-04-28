const { Router } = require('express');
const { upload, listPublic, getOnePublic, listAdmin, create, update, remove, updateStatus } = require('../controllers/article.controller');
const authMiddleware = require('../utils/auth.middleware');

const router = Router();

// Public routes
router.get('/articles', listPublic);
router.get('/articles/:id', getOnePublic);

// Admin routes
router.get('/office/articles', authMiddleware, listAdmin);
router.post('/office/articles', authMiddleware, upload.single('image'), create);
router.put('/office/articles/:id', authMiddleware, upload.single('image'), update);
router.delete('/office/articles/:id', authMiddleware, remove);
router.patch('/office/articles/:id/status', authMiddleware, updateStatus);

module.exports = router;
