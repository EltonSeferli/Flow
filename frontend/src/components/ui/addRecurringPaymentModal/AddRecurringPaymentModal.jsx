import { useMemo, useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import ErrorBanner from "../errorBanner/ErrorBanner";
import Input from "../input/Input";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./AddRecurringPaymentModal.module.css";

const initialForm = {
  title: "",
  amount: "",
  due_date: "",
  account_id: "",
  goal_id: "",
  frequency: "MONTHLY",
};

const buildInitialForm = (initialValues) => ({
  title: initialValues?.title || "",
  amount:
    initialValues?.amount !== undefined && initialValues?.amount !== null
      ? String(initialValues.amount)
      : "",
  due_date: initialValues?.due_date || "",
  account_id:
    initialValues?.account_id !== undefined &&
    initialValues?.account_id !== null
      ? String(initialValues.account_id)
      : "",
  goal_id:
    initialValues?.goal_id !== undefined && initialValues?.goal_id !== null
      ? String(initialValues.goal_id)
      : "",
  frequency: initialValues?.frequency || "MONTHLY",
});

function AddRecurringPaymentModal({
  isOpen,
  accounts,
  error,
  isSubmitting,
  isDeleting = false,
  title,
  description,
  submitLabel,
  deleteLabel,
  initialValues,
  goals,
  onClose,
  onCreate,
  onDelete,
}) {
  const { t } = useTranslate();
  const [formState, setFormState] = useState(() =>
    buildInitialForm(initialValues),
  );

  const resolvedTitle =
    title ||
    t("components.addRecurringPaymentModal.title", "Add Recurring Payment");
  const resolvedDescription =
    description ||
    t(
      "components.addRecurringPaymentModal.description",
      "Configure recurring obligations with amount and due date.",
    );
  const resolvedSubmitLabel =
    submitLabel || t("recurring.addPayment", "Add Payment");
  const resolvedDeleteLabel =
    deleteLabel || t("recurring.deletePayment", "Delete Payment");

  const paymentTypeOptions = [
    {
      value: "MONTHLY",
      label: t("recurring.monthly", "Monthly"),
      description: t(
        "components.addRecurringPaymentModal.monthlyDescription",
        "Repeats every month. When marked completed, a new pending payment is auto-created for next month.",
      ),
    },
    {
      value: "ONE_TIME",
      label: t("recurring.oneTime", "One Time"),
      description: t(
        "components.addRecurringPaymentModal.oneTimeDescription",
        "Runs only once. When marked completed, it will not be recreated again.",
      ),
    },
  ];

  const accountOptions = useMemo(() => accounts || [], [accounts]);
  const goalOptions = useMemo(() => goals || [], [goals]);
  const hasGoalOptions = goalOptions.length > 0 || Boolean(formState.goal_id);

  const selectedAccountCurrency = useMemo(() => {
    if (!formState.account_id) {
      return "AZN";
    }
    const account = accountOptions.find(
      (acc) => String(acc.id) === String(formState.account_id),
    );
    return account?.currency || "AZN";
  }, [accountOptions, formState.account_id]);

  if (!isOpen) {
    return null;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const payload = {
      title: formState.title.trim(),
      amount: Number(formState.amount),
      due_date: formState.due_date,
      account_id: Number(formState.account_id),
      frequency: formState.frequency,
    };

    if (formState.goal_id) {
      payload.goal_id = formState.goal_id;
    }

    onCreate(payload, () => {
      setFormState(initialForm);
    });
  };

  const handleClose = () => {
    setFormState(initialForm);
    onClose();
  };

  return (
    <div className={styles.backdrop} role="presentation">
      <div className={styles.modal} role="dialog" aria-modal="true">
        <div className={styles.head}>
          <div>
            <h2>{resolvedTitle}</h2>
            <p>{resolvedDescription}</p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
          >
            <CloseRoundedIcon sx={{ fontSize: 24 }} />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.label} htmlFor="title">
            {t(
              "components.addRecurringPaymentModal.paymentTitle",
              "Payment Title",
            )}
          </label>
          <Input
            id="title"
            name="title"
            className={styles.input}
            placeholder={t(
              "components.addRecurringPaymentModal.paymentTitlePlaceholder",
              "e.g. Office Rent",
            )}
            value={formState.title}
            onChange={handleChange}
            required
          />

          <div className={styles.twoCol}>
            <div>
              <label className={styles.label} htmlFor="account_id">
                {t("accounts.title", "Account")}
              </label>
              <select
                id="account_id"
                name="account_id"
                className={styles.input}
                value={formState.account_id}
                onChange={handleChange}
                required
              >
                <option value="">
                  {t(
                    "components.addRecurringPaymentModal.selectAccount",
                    "Select account",
                  )}
                </option>
                {accountOptions.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={styles.label} htmlFor="goal_id">
                {t("components.addRecordModal.goal", "Goal")}
              </label>
              {hasGoalOptions ? (
                <select
                  id="goal_id"
                  name="goal_id"
                  className={styles.input}
                  value={formState.goal_id}
                  onChange={handleChange}
                >
                  <option value="">
                    {t("components.addRecurringPaymentModal.noGoal", "No goal")}
                  </option>
                  {goalOptions.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.title}
                    </option>
                  ))}
                </select>
              ) : (
                <div className={styles.emptyGoalState}>
                  <p>
                    {t(
                      "components.addRecordModal.noGoals",
                      "No goals available",
                    )}
                  </p>
                  <span>
                    {t(
                      "components.addRecurringPaymentModal.createGoalFirst",
                      "Create a goal first to link this payment.",
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>

          <label className={styles.label} htmlFor="due_date">
            {t("recurring.nextDueDate", "Due Date")}
          </label>
          <Input
            id="due_date"
            name="due_date"
            className={styles.input}
            type="date"
            value={formState.due_date}
            onChange={handleChange}
            required
          />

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

          <label className={styles.label}>
            {t(
              "components.addRecurringPaymentModal.paymentType",
              "Payment Type",
            )}
          </label>
          <div className={styles.frequencyGrid}>
            {paymentTypeOptions.map((option) => (
              <label key={option.value} className={styles.frequencyOption}>
                <Input
                  type="radio"
                  name="frequency"
                  value={option.value}
                  variant="radio"
                  checked={formState.frequency === option.value}
                  onChange={handleChange}
                />
                <span className={styles.frequencyTitle}>{option.label}</span>
                <span className={styles.frequencyInfo}>
                  {option.description}
                </span>
              </label>
            ))}
          </div>

          <ErrorBanner message={error} />

          <div className={styles.actions}>
            <div className={styles.leftActions}>
              {onDelete ? (
                <Button
                  type="button"
                  variant="secondary"
                  className={styles.deleteBtn}
                  onClick={onDelete}
                  disabled={isSubmitting || isDeleting}
                >
                  {isDeleting
                    ? t("components.goalModal.deleting", "Deleting...")
                    : resolvedDeleteLabel}
                </Button>
              ) : null}
            </div>
            <Button
              type="button"
              variant="secondary"
              className={styles.cancelBtn}
              onClick={handleClose}
              disabled={isSubmitting || isDeleting}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t("common.saving", "Saving...")
                : resolvedSubmitLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddRecurringPaymentModal;
