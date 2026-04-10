const { Op } = require("sequelize");
const ExcelJS = require("exceljs");
const { sequelize, Transaction, Account, Category } = require("../models");

const parseAmount = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    return null;
  }
  return Number(number.toFixed(2));
};

const buildTransactionWhere = (query = {}) => {
  const where = {};

  if (query.type) {
    where.type = query.type;
  }

  if (query.category_id) {
    where.category_id = query.category_id;
  }

  if (query.account_id) {
    const accountId = Number(query.account_id);
    where[Op.or] = [
      { from_account_id: accountId },
      { to_account_id: accountId },
    ];
  }

  return where;
};

const buildTransactionExportRows = (transactions = []) =>
  transactions.map((item) => {
    const currency =
      item.fromAccount?.currency || item.toAccount?.currency || "AZN";
    const amount = Number(item.amount || 0);
    const signedAmount = item.type === "EXPENSE" ? -amount : amount;

    return {
      date: item.transaction_date,
      description: item.description || item.type,
      type: item.type,
      fromAccount: item.fromAccount?.name || "-",
      toAccount: item.toAccount?.name || "-",
      category: item.category?.name || item.type,
      amount: Number(signedAmount.toFixed(2)),
      currency,
    };
  });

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
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const where = buildTransactionWhere(req.query);

    const { rows: transactions, count: totalItems } =
      await Transaction.findAndCountAll({
        where,
        include: [
          { model: Category, as: "category" },
          { model: Account, as: "fromAccount" },
          { model: Account, as: "toAccount" },
        ],
        order: [["transaction_date", "DESC"]],
        limit,
        offset,
      });

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return res.status(200).json({
      ok: true,
      data: {
        items: transactions,
        pagination: {
          page,
          limit,
          totalItems,
          totalPages,
          hasPrevPage: page > 1,
          hasNextPage: page < totalPages,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
    });
  }
};

const exportTransactions = async (req, res) => {
  try {
    const where = buildTransactionWhere(req.query);

    const transactions = await Transaction.findAll({
      where,
      include: [
        { model: Category, as: "category" },
        { model: Account, as: "fromAccount" },
        { model: Account, as: "toAccount" },
      ],
      order: [["transaction_date", "DESC"]],
    });

    const exportRows = buildTransactionExportRows(transactions);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "FinanceX";
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet("Transactions", {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    worksheet.columns = [
      { header: "Date", key: "date", width: 15 },
      { header: "Description", key: "description", width: 32 },
      { header: "Type", key: "type", width: 14 },
      { header: "From Account", key: "fromAccount", width: 22 },
      { header: "To Account", key: "toAccount", width: 22 },
      { header: "Category", key: "category", width: 22 },
      { header: "Amount", key: "amount", width: 16 },
      { header: "Currency", key: "currency", width: 12 },
    ];

    worksheet.addRows(
      exportRows.map((row) => ({
        ...row,
        date: new Date(row.date),
      })),
    );

    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F2C8B" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    });

    worksheet.getColumn("date").numFmt = "dd mmm yyyy";
    worksheet.getColumn("amount").numFmt = "#,##0.00;[Red]-#,##0.00";

    worksheet.eachRow((row, rowNumber) => {
      row.height = rowNumber === 1 ? 22 : 20;
      if (rowNumber > 1) {
        row.eachCell((cell, colNumber) => {
          cell.alignment = {
            vertical: "middle",
            horizontal: colNumber === 7 ? "right" : "left",
          };
          if (rowNumber % 2 === 0) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF8FAFF" },
            };
          }
        });
      }
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const stamp = new Date().toISOString().slice(0, 10);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=transactions-export-${stamp}.xlsx`,
    );

    return res.status(200).send(Buffer.from(buffer));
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
  exportTransactions,
  createTransaction,
  createTransactionEntry,
};
