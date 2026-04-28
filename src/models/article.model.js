const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Article = sequelize.define('Article', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  excerpt: { type: DataTypes.STRING(500), allowNull: false },
  content: { type: DataTypes.TEXT('long'), allowNull: false },
  category: {
    type: DataTypes.ENUM(
      'Investment', 'Auction', 'Strategy', 'Market Analysis',
      'Risk Management', 'Property Valuation'
    ),
    allowNull: false,
  },
  author: { type: DataTypes.STRING, allowNull: false },
  status: {
    type: DataTypes.ENUM('Draft', 'Published'),
    allowNull: false,
    defaultValue: 'Draft',
  },
  tags: { type: DataTypes.STRING, allowNull: true },
  readTime: { type: DataTypes.STRING, allowNull: true },
  views: { type: DataTypes.INTEGER, defaultValue: 0 },
  image: { type: DataTypes.STRING, allowNull: true },
});

module.exports = Article;
