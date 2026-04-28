const { Router } = require('express');
const { submit, list, getOne, remove } = require('../controllers/message.controller');
const authMiddleware = require('../utils/auth.middleware');

const router = Router();

// Public route
router.post('/messages', submit);

// Admin routes
router.get('/office/messages', authMiddleware, list);
router.get('/office/messages/:id', authMiddleware, getOne);
router.delete('/office/messages/:id', authMiddleware, remove);

module.exports = router;
