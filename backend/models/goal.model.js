const { DataTypes } = require("sequelize");
const sequelize = require("../config/db_connection");

const Goal = sequelize.define(
  "Goal",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    target_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
    },
    current_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0,
    },
    user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
  },
  {
    tableName: "goals",
  },
);

module.exports = Goal;
