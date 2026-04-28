const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const EarlyAccessRegistration = sequelize.define('EarlyAccessRegistration', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  earlyAccessId: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING, allowNull: false },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: { isEmail: true },
  },
  phone: { type: DataTypes.STRING, allowNull: false },
});

module.exports = EarlyAccessRegistration;
