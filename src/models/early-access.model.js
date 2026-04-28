const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const EarlyAccess = sequelize.define('EarlyAccess', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  type: {
    type: DataTypes.ENUM(
      'Land', 'Building', 'Apartment', 'Shop', 'Villa', 'Commercial Property',
      'Industrial Land', 'Retail Property', 'Residential Property',
      'Hospitality Property', 'Industrial Property', 'Other'
    ),
    allowNull: true,
  },
  location: { type: DataTypes.STRING, allowNull: false },
  area: { type: DataTypes.STRING, allowNull: true },
  buildingArea: { type: DataTypes.STRING, allowNull: true },
  fieldArea: { type: DataTypes.STRING, allowNull: true },
  estimate: { type: DataTypes.STRING, allowNull: false },
  projectedEstimate: { type: DataTypes.STRING, allowNull: true },
  return: { type: DataTypes.STRING, allowNull: true },
  deadline: { type: DataTypes.DATEONLY, allowNull: false },
  status: {
    type: DataTypes.ENUM('Active', 'Closed'),
    allowNull: false,
    defaultValue: 'Active',
  },
  coordinates: { type: DataTypes.STRING, allowNull: true },
  images: { type: DataTypes.JSON, allowNull: true, defaultValue: [] },
});

module.exports = EarlyAccess;
