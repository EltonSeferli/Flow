const {
  sequelize,
  RecurringPayment,
  Account,
  Goal,
  Category,
} = require("../models");
const ExcelJS = require("exceljs");
const { createTransactionEntry } = require("./transactions.controller");
const { createAuditLog } = require("../utils/auditLog");

const getNextMonthlyDueDate = (dateValue) => {
  const current = new Date(`${dateValue}T00:00:00.000Z`);
  const year = current.getUTCFullYear();
  const month = current.getUTCMonth();
  const day = current.getUTCDate();

  const nextMonthLastDay = new Date(Date.UTC(year, month + 2, 0)).getUTCDate();
  const safeDay = Math.min(day, nextMonthLastDay);
  const nextDueDate = new Date(Date.UTC(year, month + 1, safeDay));

  return nextDueDate.toISOString().slice(0, 10);
};

const createRecurringPayment = async (req, res) => {
  try {
    const { title, amount, due_date, account_id, goal_id, frequency } =
      req.body;

    const account = await Account.findOne({
      where: {
        id: account_id,
        user_id: req.user.id,
        deleted: false,
      },
    });
    if (!account) {
      return res.status(404).json({
        ok: false,
        message: "account not found",
      });
    }

    let goal = null;
    if (goal_id) {
      goal = await Goal.findOne({
        where: { id: goal_id, user_id: req.user.id },
      });

      if (!goal) {
        return res.status(404).json({
          ok: false,
          message: "goal not found",
        });
      }
    }

    const recurringPayment = await RecurringPayment.create({
      title,
      amount: Number(Number(amount).toFixed(2)),
      due_date,
      user_id: req.user.id,
      account_id,
      goal_id: goal?.id || null,
      frequency,
      status: "PENDING",
    });

    const recurringPaymentWithAccount = await RecurringPayment.findByPk(
      recurringPayment.id,
      {
        include: [
          { model: Account, as: "account" },
          { model: Goal, as: "goal" },
        ],
      },
    );

    await createAuditLog({
      req,
      action: "RECURRING_PAYMENT_CREATED",
      message: `Recurring payment created: ${recurringPayment.title}`,
      details: {
        recurring_payment_id: recurringPayment.id,
        title: recurringPayment.title,
        amount: recurringPayment.amount,
        due_date: recurringPayment.due_date,
        frequency: recurringPayment.frequency,
        account_id: recurringPayment.account_id,
        goal_id: recurringPayment.goal_id,
      },
    });

    return res.status(201).json({
      ok: true,
      data: recurringPaymentWithAccount,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const getRecurringPayments = async (req, res) => {
  try {
    const recurringPayments = await RecurringPayment.findAll({
      where: { user_id: req.user.id },
      include: [
        { model: Account, as: "account" },
        { model: Goal, as: "goal" },
      ],
      order: [["due_date", "ASC"]],
    });

    return res.status(200).json({
      ok: true,
      data: recurringPayments,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const EXPORT_ROW_LIMIT = 10_000;

const exportRecurringPayments = async (req, res) => {
  try {
    const recurringPayments = await RecurringPayment.findAll({
      where: { user_id: req.user.id },
      include: [
        { model: Account, as: "account" },
        { model: Goal, as: "goal" },
      ],
      order: [["due_date", "ASC"]],
      limit: EXPORT_ROW_LIMIT,
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "FinanceX";
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet("Recurring Payments", {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    worksheet.columns = [
      { header: "Title", key: "title", width: 32 },
      { header: "Amount", key: "amount", width: 16 },
      { header: "Currency", key: "currency", width: 12 },
      { header: "Due Date", key: "dueDate", width: 15 },
      { header: "Frequency", key: "frequency", width: 14 },
      { header: "Status", key: "status", width: 14 },
      { header: "Account", key: "account", width: 24 },
      { header: "Goal", key: "goal", width: 24 },
    ];

    worksheet.addRows(
      recurringPayments.map((item) => ({
        title: item.title,
        amount: Number(item.amount || 0),
        currency: item.account?.currency || "AZN",
        dueDate: new Date(item.due_date),
        frequency: item.frequency,
        status: item.status,
        account: item.account?.name || "-",
        goal: item.goal?.title || "-",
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

    worksheet.getColumn("amount").numFmt = "#,##0.00;[Red]-#,##0.00";
    worksheet.getColumn("dueDate").numFmt = "dd mmm yyyy";

    worksheet.eachRow((row, rowNumber) => {
      row.height = rowNumber === 1 ? 22 : 20;
      if (rowNumber > 1) {
        row.eachCell((cell, colNumber) => {
          cell.alignment = {
            vertical: "middle",
            horizontal: colNumber === 2 ? "right" : "left",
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
      `attachment; filename=recurring-payments-${stamp}.xlsx`,
    );

    return res.status(200).send(Buffer.from(buffer));
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: "Internal server error",
    });
  }
};

const updateRecurringStatus = async (req, res) => {
  const dbTransaction = await sequelize.transaction();

  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["COMPLETED", "CANCELLED"];
    if (!validStatuses.includes(status)) {
      await dbTransaction.rollback();
      return res.status(400).json({
        ok: false,
        message: "status must be COMPLETED or CANCELLED",
      });
    }

    const recurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: req.user.id,
      },
      transaction: dbTransaction,
      lock: dbTransaction.LOCK.UPDATE,
    });

    if (!recurringPayment) {
      await dbTransaction.rollback();
      return res.status(404).json({
        ok: false,
        message: "recurring payment not found",
      });
    }

    if (status === "COMPLETED" && recurringPayment.status !== "COMPLETED") {
      const linkedGoal = recurringPayment.goal_id
        ? await Goal.findByPk(recurringPayment.goal_id, {
            transaction: dbTransaction,
            lock: dbTransaction.LOCK.UPDATE,
          })
        : null;

      if (recurringPayment.goal_id && !linkedGoal) {
        throw new Error("goal not found");
      }

      const goalCategory = linkedGoal
        ? await Category.findOne({
            where: { name: "Goal", type: "EXPENSE" },
            transaction: dbTransaction,
          })
        : null;

      await createTransactionEntry(
        {
          amount: recurringPayment.amount,
          type: "EXPENSE",
          from_account_id: recurringPayment.account_id,
          description: `Recurring payment: ${recurringPayment.title}`,
          category_id: goalCategory?.id || undefined,
          goal_id: linkedGoal?.id || undefined,
          transaction_date: new Date(),
        },
        { dbTransaction, userId: req.user.id },
      );

      if (recurringPayment.frequency === "MONTHLY") {
        await RecurringPayment.create(
          {
            title: recurringPayment.title,
            amount: recurringPayment.amount,
            due_date: getNextMonthlyDueDate(recurringPayment.due_date),
            user_id: req.user.id,
            account_id: recurringPayment.account_id,
            goal_id: recurringPayment.goal_id,
            frequency: recurringPayment.frequency,
            status: "PENDING",
          },
          { transaction: dbTransaction },
        );
      }
    }

    recurringPayment.status = status;
    await recurringPayment.save({ transaction: dbTransaction });

    await dbTransaction.commit();

    const refreshedRecurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: req.user.id,
      },
      include: [
        { model: Account, as: "account" },
        { model: Goal, as: "goal" },
      ],
    });

    await createAuditLog({
      req,
      action: "RECURRING_PAYMENT_UPDATED",
      message: `Recurring payment updated: ${recurringPayment.title}`,
      details: {
        recurring_payment_id: recurringPayment.id,
        updated_fields: Object.keys(req.body || {}),
      },
    });

    await createAuditLog({
      req,
      action:
        status === "COMPLETED"
          ? "RECURRING_PAYMENT_COMPLETED"
          : "RECURRING_PAYMENT_STATUS_UPDATED",
      message: `Recurring payment status updated: ${recurringPayment.title}`,
      details: {
        recurring_payment_id: recurringPayment.id,
        status,
        created_follow_up_payment:
          status === "COMPLETED" && recurringPayment.frequency === "MONTHLY",
      },
    });

    return res.status(200).json({
      ok: true,
      data: refreshedRecurringPayment,
    });
  } catch (error) {
    await dbTransaction.rollback();
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const updateRecurringPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, amount, due_date, account_id, goal_id, frequency } =
      req.body;

    const recurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: req.user.id,
      },
    });

    if (!recurringPayment) {
      return res.status(404).json({
        ok: false,
        message: "recurring payment not found",
      });
    }

    if (account_id !== undefined) {
      const account = await Account.findOne({
        where: {
          id: account_id,
          user_id: req.user.id,
          deleted: false,
        },
      });
      if (!account) {
        return res.status(404).json({
          ok: false,
          message: "account not found",
        });
      }
      recurringPayment.account_id = account_id;
    }

    if (goal_id !== undefined) {
      if (goal_id === null || goal_id === "") {
        recurringPayment.goal_id = null;
      } else {
        const goal = await Goal.findOne({
          where: { id: goal_id, user_id: req.user.id },
        });

        if (!goal) {
          return res.status(404).json({
            ok: false,
            message: "goal not found",
          });
        }

        recurringPayment.goal_id = goal_id;
      }
    }

    if (title !== undefined) {
      recurringPayment.title = title;
    }

    if (amount !== undefined) {
      recurringPayment.amount = Number(Number(amount).toFixed(2));
    }

    if (due_date !== undefined) {
      recurringPayment.due_date = due_date;
    }

    if (frequency !== undefined) {
      recurringPayment.frequency = frequency;
    }

    await recurringPayment.save();

    const refreshedRecurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: req.user.id,
      },
      include: [
        { model: Account, as: "account" },
        { model: Goal, as: "goal" },
      ],
    });

    return res.status(200).json({
      ok: true,
      data: refreshedRecurringPayment,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

const deleteRecurringPayment = async (req, res) => {
  try {
    const { id } = req.params;

    const recurringPayment = await RecurringPayment.findOne({
      where: {
        id,
        user_id: req.user.id,
      },
    });

    if (!recurringPayment) {
      return res.status(404).json({
        ok: false,
        message: "recurring payment not found",
      });
    }

    await recurringPayment.destroy();

    await createAuditLog({
      req,
      action: "RECURRING_PAYMENT_DELETED",
      message: `Recurring payment deleted: ${recurringPayment.title}`,
      details: {
        recurring_payment_id: recurringPayment.id,
        title: recurringPayment.title,
      },
    });

    return res.status(200).json({
      ok: true,
      data: { id },
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      message: error.message,
    });
  }
};

module.exports = {
  createRecurringPayment,
  getRecurringPayments,
  exportRecurringPayments,
  updateRecurringStatus,
  updateRecurringPayment,
  deleteRecurringPayment,
};
