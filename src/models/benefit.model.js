const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Benefit = sequelize.define('Benefit', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  module: {
    type: DataTypes.ENUM('Home', 'Auction', 'Early Access'),
    allowNull: false,
  },
  description: { type: DataTypes.TEXT, allowNull: true },
  icon: { type: DataTypes.STRING, allowNull: true },
  order: { type: DataTypes.INTEGER, defaultValue: 0 },
});

module.exports = Benefit;
