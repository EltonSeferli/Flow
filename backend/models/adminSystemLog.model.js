const { DataTypes } = require("sequelize");
const sequelize = require("../config/db_connection");

const AdminSystemLog = sequelize.define(
  "AdminSystemLog",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    actor_user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    level: {
      type: DataTypes.ENUM("INFO", "WARNING", "ERROR"),
      allowNull: false,
      defaultValue: "INFO",
    },
    action: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    message: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    request_ip: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    user_agent: {
      type: DataTypes.STRING(512),
      allowNull: true,
    },
  },
  {
    tableName: "admin_system_logs",
    indexes: [
      {
        fields: ["created_at"],
        name: "idx_admin_system_logs_created_at",
      },
      {
        fields: ["level"],
        name: "idx_admin_system_logs_level",
      },
      {
        fields: ["action"],
        name: "idx_admin_system_logs_action",
      },
    ],
  },
);

module.exports = AdminSystemLog;
