const { Router } = require('express');
const { getStats, getAssetTrends, getAssetDistribution, getUserGrowth } = require('../controllers/dashboard.controller');
const authMiddleware = require('../utils/auth.middleware');

const router = Router();

router.get('/office/dashboard/stats', authMiddleware, getStats);
router.get('/office/dashboard/asset-trends', authMiddleware, getAssetTrends);
router.get('/office/dashboard/asset-distribution', authMiddleware, getAssetDistribution);
router.get('/office/dashboard/user-growth', authMiddleware, getUserGrowth);

module.exports = router;
