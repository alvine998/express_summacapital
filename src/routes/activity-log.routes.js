const { Router } = require('express');
const { list, clear, exportLog } = require('../controllers/activity-log.controller');
const authMiddleware = require('../utils/auth.middleware');

const router = Router();

router.get('/office/activity-log', authMiddleware, list);
router.delete('/office/activity-log', authMiddleware, clear);
router.get('/office/activity-log/export', authMiddleware, exportLog);

module.exports = router;
