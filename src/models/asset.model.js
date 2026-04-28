const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Asset = sequelize.define('Asset', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  type: {
    type: DataTypes.ENUM(
      'Land', 'Building', 'Apartment', 'Shop', 'Villa', 'Commercial Property',
      'Industrial Land', 'Retail Property', 'Residential Property',
      'Hospitality Property', 'Industrial Property', 'Other'
    ),
    allowNull: false,
  },
  description: { type: DataTypes.TEXT, allowNull: true },
  openingPrice: { type: DataTypes.STRING, allowNull: true },
  estimate: { type: DataTypes.STRING, allowNull: false },
  deadline: { type: DataTypes.DATEONLY, allowNull: false },
  status: {
    type: DataTypes.ENUM('Pending', 'Publish', 'Rejected', 'Active', 'Upcoming', 'Closed'),
    allowNull: false,
    defaultValue: 'Pending',
  },
  badge: { type: DataTypes.STRING, allowNull: true },
  location: { type: DataTypes.STRING, allowNull: false },
  coordinates: { type: DataTypes.STRING, allowNull: true },
  fieldArea: { type: DataTypes.STRING, allowNull: true },
  buildingArea: { type: DataTypes.STRING, allowNull: true },
  area: { type: DataTypes.STRING, allowNull: true },
  images: { type: DataTypes.JSON, allowNull: true, defaultValue: [] },
});

module.exports = Asset;
