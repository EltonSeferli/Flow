const { sequelize, RecurringPayment, Account } = require("../models");
const { createTransactionEntry } = require("./transactions.controller");

const getRecurringPayments = async (req, res) => {
  try {
    const recurringPayments = await RecurringPayment.findAll({
      include: [{ model: Account, as: "account" }],
      order: [["due_date", "ASC"]],
    });

    return res.status(200).json({
      ok: true,
      data: recurringPayments,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      message: error.message,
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

    const recurringPayment = await RecurringPayment.findByPk(id, {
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
      await createTransactionEntry(
        {
          amount: recurringPayment.amount,
          type: "EXPENSE",
          from_account_id: recurringPayment.account_id,
          description: `Recurring payment: ${recurringPayment.title}`,
          transaction_date: new Date(),
        },
        { dbTransaction },
      );
    }

    recurringPayment.status = status;
    await recurringPayment.save({ transaction: dbTransaction });

    await dbTransaction.commit();

    const refreshedRecurringPayment = await RecurringPayment.findByPk(id, {
      include: [{ model: Account, as: "account" }],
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

module.exports = {
  getRecurringPayments,
  updateRecurringStatus,
};
