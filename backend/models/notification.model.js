const { DataTypes } = require("sequelize");
const sequelize = require("../config/db_connection");

const Notification = sequelize.define(
  "Notification",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    notification_key: {
      type: DataTypes.STRING(191),
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(191),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    severity: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: "INFO",
    },
    is_read: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    read_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    email_sent_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    telegram_sent_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    tableName: "notifications",
    indexes: [
      {
        unique: true,
        fields: ["user_id", "notification_key"],
        name: "uq_notifications_user_key",
      },
      {
        fields: ["user_id", "is_read"],
        name: "idx_notifications_user_read",
      },
    ],
  },
);

module.exports = Notification;
