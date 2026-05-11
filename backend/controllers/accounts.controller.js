const { Op } = require("sequelize");
const { Account, Transaction, Category } = require("../models");
const { createAuditLog } = require("../utils/auditLog");

const getAccounts = async (req, res) => {
  try {
    const accounts = await Account.findAll({
      where: {
        deleted: false,
        user_id: req.user.id,
      },
      order: [["created_at", "DESC"]],
    });

    return res.status(200).json({
      ok: true,
      data: accounts,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const createAccount = async (req, res) => {
  try {
    const { name, type, balance, currency } = req.body;

    if (!name || !type) {
      return res.status(400).json({
        ok: false,
        message: "name and type are required",
      });
    }

    const validTypes = ["CASH", "BANK", "CREDIT"];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        ok: false,
        message: "type must be CASH, BANK or CREDIT",
      });
    }

    const parsedBalance = balance == null ? 0 : Number(balance);
    if (!Number.isFinite(parsedBalance)) {
      return res.status(400).json({
        ok: false,
        message: "balance must be a number",
      });
    }

    const account = await Account.create({
      name,
      type,
      balance: Number(parsedBalance.toFixed(2)),
      currency: (currency || "AZN").toUpperCase(),
      user_id: req.user.id,
    });

    await createAuditLog({
      req,
      action: "ACCOUNT_CREATED",
      message: `Account created: ${account.name}`,
      details: {
        account_id: account.id,
        name: account.name,
        type: account.type,
        currency: account.currency,
        balance: account.balance,
      },
    });

    return res.status(201).json({
      ok: true,
      data: account,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const updateAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, balance, currency } = req.body;

    const account = await Account.findOne({
      where: {
        id,
        deleted: false,
        user_id: req.user.id,
      },
    });
    if (!account) {
      return res.status(404).json({
        ok: false,
        message: "account not found",
      });
    }

    const payload = {};

    if (name != null) {
      payload.name = String(name).trim();
    }

    if (type != null) {
      const validTypes = ["CASH", "BANK", "CREDIT"];
      if (!validTypes.includes(type)) {
        return res.status(400).json({
          ok: false,
          message: "type must be CASH, BANK or CREDIT",
        });
      }
      payload.type = type;
    }

    if (balance != null) {
      const parsedBalance = Number(balance);
      if (!Number.isFinite(parsedBalance)) {
        return res.status(400).json({
          ok: false,
          message: "balance must be a number",
        });
      }
      payload.balance = Number(parsedBalance.toFixed(2));
    }

    if (currency != null) {
      payload.currency = String(currency).trim().toUpperCase();
    }

    await account.update(payload);

    await createAuditLog({
      req,
      action: "ACCOUNT_UPDATED",
      message: `Account updated: ${account.name}`,
      details: {
        account_id: account.id,
        updated_fields: Object.keys(payload),
      },
    });

    return res.status(200).json({
      ok: true,
      data: account,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const { id } = req.params;

    const account = await Account.findOne({
      where: {
        id,
        deleted: false,
        user_id: req.user.id,
      },
    });
    if (!account) {
      return res.status(404).json({
        ok: false,
        message: "account not found",
      });
    }

    await account.update({ deleted: true });

    await createAuditLog({
      req,
      action: "ACCOUNT_DELETED",
      message: `Account archived: ${account.name}`,
      details: {
        account_id: account.id,
        name: account.name,
      },
    });

    return res.status(200).json({
      ok: true,
      message: "Account archived successfully",
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const getAccountById = async (req, res) => {
  try {
    const { id } = req.params;

    const account = await Account.findOne({
      where: {
        id,
        deleted: false,
        user_id: req.user.id,
      },
    });
    if (!account) {
      return res.status(404).json({
        ok: false,
        message: "account not found",
      });
    }

    const recentTransactions = await Transaction.findAll({
      where: {
        user_id: req.user.id,
        [Op.or]: [{ from_account_id: id }, { to_account_id: id }],
      },
      include: [{ model: Category, as: "category" }],
      order: [["transaction_date", "DESC"]],
      limit: 10,
    });

    return res.status(200).json({
      ok: true,
      data: {
        account,
        recentTransactions,
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  getAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
  getAccountById,
};
