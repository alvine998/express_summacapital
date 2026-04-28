const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const CompanyProfile = sequelize.define('CompanyProfile', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: true },
  slogan: { type: DataTypes.STRING, allowNull: true },
  vision: { type: DataTypes.TEXT, allowNull: true },
  mission: { type: DataTypes.TEXT, allowNull: true },
  values: { type: DataTypes.TEXT, allowNull: true },
  ourStory: { type: DataTypes.TEXT, allowNull: true },
  address: { type: DataTypes.STRING, allowNull: true },
  phone: { type: DataTypes.STRING, allowNull: true },
  email: { type: DataTypes.STRING, allowNull: true },
  established: { type: DataTypes.STRING, allowNull: true },
  yearHistory: { type: DataTypes.JSON, allowNull: true, defaultValue: [] },
});

module.exports = CompanyProfile;
