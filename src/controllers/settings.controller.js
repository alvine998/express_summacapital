const path = require('path');
const CompanyProfile = require('../models/company-profile.model');
const OrgMember = require('../models/org-member.model');
const Service = require('../models/service.model');
const KnowUs = require('../models/know-us.model');
const Benefit = require('../models/benefit.model');
const { createImageUpload, deleteFile } = require('../utils/upload');
const { logActivity } = require('../utils/activity-log.helper');
const R = require('../utils/response');

const orgMemberUpload = createImageUpload('org-members', 5);

// --- Company Profile ---

// GET /office/settings/profile
const getProfile = async (req, res) => {
  try {
    let profile = await CompanyProfile.findOne();
    if (!profile) profile = await CompanyProfile.create({});
    return R.ok(res, profile);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// PUT /office/settings/profile
const updateProfile = async (req, res) => {
  try {
    let profile = await CompanyProfile.findOne();
    if (!profile) profile = await CompanyProfile.create({});

    const { name, slogan, vision, mission, values, ourStory, address, phone, email, established, yearHistory } = req.body;
    await profile.update({ name, slogan, vision, mission, values, ourStory, address, phone, email, established, yearHistory });

    await logActivity({
      type: 'UPDATE_SETTINGS',
      label: 'Updated company profile',
      user: req.user?.name,
      userId: req.user?.id,
      ipAddress: req.ip,
    });

    return R.ok(res, profile);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// --- Organization Members ---

const listOrgMembers = async (req, res) => {
  try {
    const members = await OrgMember.findAll({ order: [['order', 'ASC'], ['createdAt', 'ASC']] });
    return R.ok(res, members);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const createOrgMember = async (req, res) => {
  try {
    const { name, position, description, order } = req.body;
    if (!name || !position) return R.badRequest(res, 'name and position are required');

    const photo = req.file ? `uploads/org-members/${path.basename(req.file.path)}` : null;
    const member = await OrgMember.create({ name, position, description, photo, order: order || 0 });
    return R.created(res, member);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const updateOrgMember = async (req, res) => {
  try {
    const member = await OrgMember.findByPk(req.params.id);
    if (!member) return R.notFound(res, 'Member not found');

    const { name, position, description, order } = req.body;
    let photo = member.photo;
    if (req.file) {
      if (photo) deleteFile(path.join(process.cwd(), photo));
      photo = `uploads/org-members/${path.basename(req.file.path)}`;
    }

    await member.update({ name, position, description, photo, order });
    return R.ok(res, member);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const removeOrgMember = async (req, res) => {
  try {
    const member = await OrgMember.findByPk(req.params.id);
    if (!member) return R.notFound(res, 'Member not found');

    if (member.photo) deleteFile(path.join(process.cwd(), member.photo));
    await member.destroy();
    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// --- Services ---

const listServices = async (req, res) => {
  try {
    const services = await Service.findAll({ order: [['order', 'ASC'], ['createdAt', 'ASC']] });
    return R.ok(res, services);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const createService = async (req, res) => {
  try {
    const { title, description, icon, order } = req.body;
    if (!title) return R.badRequest(res, 'title is required');

    const service = await Service.create({ title, description, icon, order: order || 0 });
    return R.created(res, service);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const updateService = async (req, res) => {
  try {
    const service = await Service.findByPk(req.params.id);
    if (!service) return R.notFound(res, 'Service not found');

    const { title, description, icon, order } = req.body;
    await service.update({ title, description, icon, order });
    return R.ok(res, service);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const removeService = async (req, res) => {
  try {
    const service = await Service.findByPk(req.params.id);
    if (!service) return R.notFound(res, 'Service not found');

    await service.destroy();
    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// --- Know Us Channels ---

const listKnowUs = async (req, res) => {
  try {
    const channels = await KnowUs.findAll({ order: [['order', 'ASC'], ['createdAt', 'ASC']] });
    return R.ok(res, channels);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const createKnowUs = async (req, res) => {
  try {
    const { title, description, icon, order } = req.body;
    if (!title) return R.badRequest(res, 'title is required');

    const channel = await KnowUs.create({ title, description, icon, order: order || 0 });
    return R.created(res, channel);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const updateKnowUs = async (req, res) => {
  try {
    const channel = await KnowUs.findByPk(req.params.id);
    if (!channel) return R.notFound(res, 'Channel not found');

    const { title, description, icon, order } = req.body;
    await channel.update({ title, description, icon, order });
    return R.ok(res, channel);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const removeKnowUs = async (req, res) => {
  try {
    const channel = await KnowUs.findByPk(req.params.id);
    if (!channel) return R.notFound(res, 'Channel not found');

    await channel.destroy();
    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

// --- Benefits ---

const listBenefits = async (req, res) => {
  try {
    const benefits = await Benefit.findAll({ order: [['order', 'ASC'], ['createdAt', 'ASC']] });
    return R.ok(res, benefits);
  } catch (err) {
    return R.serverError(res, err);
  }
};

const createBenefit = async (req, res) => {
  try {
    const { title, module, description, icon, order } = req.body;
    if (!title || !module) return R.badRequest(res, 'title and module are required');

    const benefit = await Benefit.create({ title, module, description, icon, order: order || 0 });
    return R.created(res, benefit);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

const updateBenefit = async (req, res) => {
  try {
    const benefit = await Benefit.findByPk(req.params.id);
    if (!benefit) return R.notFound(res, 'Benefit not found');

    const { title, module, description, icon, order } = req.body;
    await benefit.update({ title, module, description, icon, order });
    return R.ok(res, benefit);
  } catch (err) {
    if (err.name === 'SequelizeValidationError') return R.validationError(res, err);
    return R.serverError(res, err);
  }
};

const removeBenefit = async (req, res) => {
  try {
    const benefit = await Benefit.findByPk(req.params.id);
    if (!benefit) return R.notFound(res, 'Benefit not found');

    await benefit.destroy();
    return R.noContent(res);
  } catch (err) {
    return R.serverError(res, err);
  }
};

module.exports = {
  orgMemberUpload,
  getProfile, updateProfile,
  listOrgMembers, createOrgMember, updateOrgMember, removeOrgMember,
  listServices, createService, updateService, removeService,
  listKnowUs, createKnowUs, updateKnowUs, removeKnowUs,
  listBenefits, createBenefit, updateBenefit, removeBenefit,
};
