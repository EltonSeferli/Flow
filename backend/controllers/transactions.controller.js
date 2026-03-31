const { Op } = require("sequelize");
const { sequelize, Transaction, Account, Category } = require("../models");

const parseAmount = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    return null;
  }
  return Number(number.toFixed(2));
};

const createTransactionEntry = async (payload, options = {}) => {
  const amount = parseAmount(payload.amount);
  if (!amount) {
    throw new Error("amount must be a positive number");
  }

  const validTypes = ["INCOME", "EXPENSE", "TRANSFER"];
  if (!validTypes.includes(payload.type)) {
    throw new Error("type must be INCOME, EXPENSE or TRANSFER");
  }

  const startedHere = !options.dbTransaction;
  const dbTransaction =
    options.dbTransaction || (await sequelize.transaction());

  try {
    let category = null;
    if (payload.category_id) {
      category = await Category.findByPk(payload.category_id, {
        transaction: dbTransaction,
      });
      if (!category) {
        throw new Error("category not found");
      }
    }

    let fromAccount = null;
    let toAccount = null;

    if (payload.from_account_id) {
      fromAccount = await Account.findByPk(payload.from_account_id, {
        transaction: dbTransaction,
        lock: dbTransaction.LOCK.UPDATE,
      });
      if (!fromAccount) {
        throw new Error("from account not found");
      }
    }

    if (payload.to_account_id) {
      toAccount = await Account.findByPk(payload.to_account_id, {
        transaction: dbTransaction,
        lock: dbTransaction.LOCK.UPDATE,
      });
      if (!toAccount) {
        throw new Error("to account not found");
      }
    }

    if (payload.type === "INCOME") {
      if (!toAccount) {
        throw new Error("to_account_id is required for INCOME");
      }
      if (category && category.type !== "INCOME") {
        throw new Error("category type must be INCOME");
      }
      const nextBalance = Number(toAccount.balance) + amount;
      await toAccount.update(
        { balance: Number(nextBalance.toFixed(2)) },
        { transaction: dbTransaction },
      );
    }

    if (payload.type === "EXPENSE") {
      if (!fromAccount) {
        throw new Error("from_account_id is required for EXPENSE");
      }
      if (category && category.type !== "EXPENSE") {
        throw new Error("category type must be EXPENSE");
      }
      const nextBalance = Number(fromAccount.balance) - amount;
      await fromAccount.update(
        { balance: Number(nextBalance.toFixed(2)) },
        { transaction: dbTransaction },
      );
    }

    if (payload.type === "TRANSFER") {
      if (!fromAccount || !toAccount) {
        throw new Error(
          "from_account_id and to_account_id are required for TRANSFER",
        );
      }
      if (Number(fromAccount.id) === Number(toAccount.id)) {
        throw new Error("from_account_id and to_account_id cannot be same");
      }

      const nextFromBalance = Number(fromAccount.balance) - amount;
      const nextToBalance = Number(toAccount.balance) + amount;

      await fromAccount.update(
        { balance: Number(nextFromBalance.toFixed(2)) },
        { transaction: dbTransaction },
      );
      await toAccount.update(
        { balance: Number(nextToBalance.toFixed(2)) },
        { transaction: dbTransaction },
      );
    }

    const createdTransaction = await Transaction.create(
      {
        amount,
        type: payload.type,
        category_id: payload.category_id || null,
        from_account_id: payload.from_account_id || null,
        to_account_id: payload.to_account_id || null,
        description: payload.description || null,
        transaction_date: payload.transaction_date || new Date(),
      },
      { transaction: dbTransaction },
    );

    if (startedHere) {
      await dbTransaction.commit();
    }

    return createdTransaction;
  } catch (error) {
    if (startedHere) {
      await dbTransaction.rollback();
    }
    throw error;
  }
};

const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.findAll({
      include: [
        { model: Category, as: "category" },
        { model: Account, as: "fromAccount" },
        { model: Account, as: "toAccount" },
      ],
      order: [["transaction_date", "DESC"]],
    });

    return res.status(200).json({
      ok: true,
      data: transactions,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

const createTransaction = async (req, res) => {
  try {
    const createdTransaction = await createTransactionEntry(req.body);

    const fullTransaction = await Transaction.findByPk(createdTransaction.id, {
      include: [
        { model: Category, as: "category" },
        { model: Account, as: "fromAccount" },
        { model: Account, as: "toAccount" },
      ],
    });

    return res.status(201).json({
      ok: true,
      data: fullTransaction,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

module.exports = {
  getTransactions,
  createTransaction,
  createTransactionEntry,
};
