import { useMemo, useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import AccountSelect from "../accountSelect/AccountSelect";
import ErrorBanner from "../errorBanner/ErrorBanner";
import Input from "../input/Input";
import Select from "../select/Select";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./AddRecordModal.module.css";

const initialForm = {
  type: "EXPENSE",
  amount: "",
  from_account_id: "",
  to_account_id: "",
  category_id: "",
  goal_id: "",
  description: "",
};

function AddRecordModal({
  isOpen,
  accounts,
  categories,
  onClose,
  onCreate,
  isSubmitting,
  error,
  goals = [],
}) {
  const { t } = useTranslate();
  const [formState, setFormState] = useState(initialForm);

  const availableFromAccounts = accounts || [];
  const availableToAccounts = useMemo(() => {
    if (!formState.from_account_id) {
      return accounts || [];
    }

    return (accounts || []).filter(
      (account) => String(account.id) !== String(formState.from_account_id),
    );
  }, [accounts, formState.from_account_id]);

  const filteredCategories = useMemo(() => {
    const categoryList = Array.isArray(categories) ? categories : [];
    const filtered = categoryList.filter(
      (category) => category && category.type === formState.type,
    );
    return filtered;
  }, [categories, formState.type]);

  const selectedCategory = useMemo(() => {
    return filteredCategories.find(
      (category) => String(category.id) === String(formState.category_id),
    );
  }, [filteredCategories, formState.category_id]);

  const selectedAccountCurrency = useMemo(() => {
    const isIncome = formState.type === "INCOME";
    let accountId = "";

    if (isIncome) {
      accountId = formState.to_account_id;
    } else {
      accountId = formState.from_account_id;
    }

    if (!accountId) {
      return "AZN";
    }

    const account = accounts.find(
      (acc) => String(acc.id) === String(accountId),
    );
    return account?.currency || "AZN";
  }, [
    accounts,
    formState.from_account_id,
    formState.to_account_id,
    formState.type,
  ]);

  const isGoalCategory = selectedCategory?.name === "Goal";

  const resetAndClose = () => {
    setFormState(initialForm);
    onClose();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormState((prev) => {
      const next = { ...prev, [name]: value };

      if (name === "type") {
        if (value === "INCOME") {
          next.from_account_id = "";
        }

        if (value === "EXPENSE") {
          next.to_account_id = "";
        }

        next.goal_id = "";
        next.category_id = "";
      }

      if (name === "category_id") {
        next.goal_id = "";
      }

      if (
        name === "from_account_id" &&
        String(value) === String(prev.to_account_id)
      ) {
        next.to_account_id = "";
      }

      return next;
    });
  };

  const handleAccountSelect = (fieldName, value) => {
    setFormState((prev) => {
      const next = { ...prev, [fieldName]: value };

      if (
        fieldName === "from_account_id" &&
        String(value) === String(prev.to_account_id)
      ) {
        next.to_account_id = "";
      }

      if (
        fieldName === "to_account_id" &&
        String(value) === String(prev.from_account_id)
      ) {
        next.from_account_id = "";
      }

      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const payload = {
      type: formState.type,
      amount: Number(formState.amount),
      description: formState.description || "Manual entry",
    };

    if (formState.from_account_id) {
      payload.from_account_id = Number(formState.from_account_id);
    }

    if (formState.to_account_id) {
      payload.to_account_id = Number(formState.to_account_id);
    }

    if (formState.category_id) {
      payload.category_id = formState.category_id;
    }

    if (formState.goal_id) {
      payload.goal_id = formState.goal_id;
    }

    onCreate(payload, () => {
      setFormState(initialForm);
    });
  };

  if (!isOpen) {
    return null;
  }

  const isIncome = formState.type === "INCOME";
  const isExpense = formState.type === "EXPENSE";

  return (
    <div className={styles.backdrop} role="presentation">
      <div className={styles.modal} role="dialog" aria-modal="true">
        <div className={styles.head}>
          <div>
            <h2>{t("components.addRecordModal.title", "Add New Record")}</h2>
            <p>
              {t(
                "components.addRecordModal.subtitle",
                "Create a new transaction with precise account mapping.",
              )}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={resetAndClose}
          >
            <CloseRoundedIcon sx={{ fontSize: 24 }} />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.twoCol}>
            <div>
              <label className={styles.label} htmlFor="type">
                {t(
                  "components.addRecordModal.transactionType",
                  "Transaction Type",
                )}
              </label>
              <Select
                id="type"
                name="type"
                className={styles.input}
                value={formState.type}
                onChange={handleChange}
              >
                <option value="EXPENSE">
                  {t("transactions.typeExpense", "Expense")}
                </option>
                <option value="INCOME">
                  {t("transactions.typeIncome", "Income")}
                </option>
                <option value="TRANSFER">
                  {t("transactions.typeTransfer", "Transfer")}
                </option>
              </Select>
            </div>

            <div>
              <label className={styles.label} htmlFor="category_id">
                {t("components.addRecordModal.category", "Category")}
              </label>
              <Select
                id="category_id"
                name="category_id"
                className={styles.input}
                value={formState.category_id}
                onChange={handleChange}
              >
                <option value="">
                  {t(
                    "components.addRecordModal.selectCategoryOptional",
                    "Select category (optional)",
                  )}
                </option>
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))
                ) : (
                  <option disabled>
                    {t(
                      "components.addRecordModal.noCategories",
                      "No categories available",
                    )}
                  </option>
                )}
              </Select>
            </div>
          </div>

          {isGoalCategory ? (
            <>
              <label className={styles.label} htmlFor="goal_id">
                {t("components.addRecordModal.goal", "Goal")}
              </label>
              <Select
                id="goal_id"
                name="goal_id"
                className={styles.input}
                value={formState.goal_id}
                onChange={handleChange}
                required
              >
                <option value="">
                  {t("components.addRecordModal.selectGoal", "Select goal")}
                </option>
                {goals.length > 0 ? (
                  goals.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.title}
                    </option>
                  ))
                ) : (
                  <option disabled>
                    {t(
                      "components.addRecordModal.noGoals",
                      "No goals available",
                    )}
                  </option>
                )}
              </Select>
            </>
          ) : null}

          <div className={styles.twoCol}>
            <div>
              <label className={styles.label} htmlFor="from_account_id">
                {t("components.addRecordModal.fromAccount", "From Account")}
              </label>
              <AccountSelect
                id="from_account_id"
                name="from_account_id"
                value={formState.from_account_id}
                options={availableFromAccounts}
                placeholder={t(
                  "components.addRecordModal.selectSource",
                  "Select source",
                )}
                emptyText={t(
                  "components.addRecordModal.noAccounts",
                  "No accounts available",
                )}
                onChange={(value) =>
                  handleAccountSelect("from_account_id", value)
                }
                disabled={isIncome}
              />
            </div>

            <div>
              <label className={styles.label} htmlFor="to_account_id">
                {t("components.addRecordModal.toAccount", "To Account")}
              </label>
              <AccountSelect
                id="to_account_id"
                name="to_account_id"
                value={formState.to_account_id}
                options={availableToAccounts}
                placeholder={t(
                  "components.addRecordModal.selectDestination",
                  "Select destination",
                )}
                emptyText={t(
                  "components.addRecordModal.noAccounts",
                  "No accounts available",
                )}
                onChange={(value) =>
                  handleAccountSelect("to_account_id", value)
                }
                disabled={isExpense}
              />
            </div>
          </div>

          <label className={styles.label} htmlFor="amount">
            {t("components.addRecordModal.amount", "Amount")}
          </label>
          <div className={styles.balanceWrap}>
            <Input
              id="amount"
              name="amount"
              className={styles.balanceInput}
              type="number"
              variant="bare"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={formState.amount}
              onChange={handleChange}
              required
            />
            <span className={styles.balanceSuffix}>
              {selectedAccountCurrency}
            </span>
          </div>

          <label className={styles.label} htmlFor="description">
            {t("components.addRecordModal.description", "Description")}
          </label>
          <textarea
            id="description"
            name="description"
            className={styles.textarea}
            placeholder={t(
              "components.addRecordModal.descriptionPlaceholder",
              "Payment details...",
            )}
            value={formState.description}
            onChange={handleChange}
            rows={4}
          />

          <ErrorBanner message={error} />

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              className={styles.cancelBtn}
              onClick={resetAndClose}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t("components.addRecordModal.creating", "Creating...")
                : t("components.addRecordModal.createRecord", "Create Record")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddRecordModal;
