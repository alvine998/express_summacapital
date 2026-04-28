const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const ActivityLog = sequelize.define('ActivityLog', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  type: { type: DataTypes.STRING, allowNull: false },
  label: { type: DataTypes.STRING, allowNull: false },
  user: { type: DataTypes.STRING, allowNull: true },
  userId: { type: DataTypes.INTEGER, allowNull: true },
  timestamp: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  ipAddress: { type: DataTypes.STRING, allowNull: true },
  details: { type: DataTypes.JSON, allowNull: true, defaultValue: {} },
}, {
  timestamps: false,
});

module.exports = ActivityLog;
