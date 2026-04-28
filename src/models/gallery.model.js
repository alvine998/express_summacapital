const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Gallery = sequelize.define('Gallery', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  category: { type: DataTypes.STRING, allowNull: false },
  images: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
  totalSize: { type: DataTypes.FLOAT, allowNull: true, defaultValue: 0 },
});

module.exports = Gallery;
