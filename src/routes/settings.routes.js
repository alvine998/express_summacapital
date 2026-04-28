const { Router } = require('express');
const {
  orgMemberUpload,
  getProfile, updateProfile,
  listOrgMembers, createOrgMember, updateOrgMember, removeOrgMember,
  listServices, createService, updateService, removeService,
  listKnowUs, createKnowUs, updateKnowUs, removeKnowUs,
  listBenefits, createBenefit, updateBenefit, removeBenefit,
} = require('../controllers/settings.controller');
const authMiddleware = require('../utils/auth.middleware');

const router = Router();

// Company profile
router.get('/office/settings/profile', authMiddleware, getProfile);
router.put('/office/settings/profile', authMiddleware, updateProfile);

// Organization members
router.get('/office/settings/organization', authMiddleware, listOrgMembers);
router.post('/office/settings/organization', authMiddleware, orgMemberUpload.single('photo'), createOrgMember);
router.put('/office/settings/organization/:id', authMiddleware, orgMemberUpload.single('photo'), updateOrgMember);
router.delete('/office/settings/organization/:id', authMiddleware, removeOrgMember);

// Services
router.get('/office/settings/services', authMiddleware, listServices);
router.post('/office/settings/services', authMiddleware, createService);
router.put('/office/settings/services/:id', authMiddleware, updateService);
router.delete('/office/settings/services/:id', authMiddleware, removeService);

// Know Us channels
router.get('/office/settings/know-us', authMiddleware, listKnowUs);
router.post('/office/settings/know-us', authMiddleware, createKnowUs);
router.put('/office/settings/know-us/:id', authMiddleware, updateKnowUs);
router.delete('/office/settings/know-us/:id', authMiddleware, removeKnowUs);

// Benefits
router.get('/office/settings/benefits', authMiddleware, listBenefits);
router.post('/office/settings/benefits', authMiddleware, createBenefit);
router.put('/office/settings/benefits/:id', authMiddleware, updateBenefit);
router.delete('/office/settings/benefits/:id', authMiddleware, removeBenefit);

module.exports = router;
