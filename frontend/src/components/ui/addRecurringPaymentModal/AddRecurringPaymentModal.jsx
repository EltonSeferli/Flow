import { useMemo, useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import ErrorBanner from "../errorBanner/ErrorBanner";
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

const paymentTypeOptions = [
  {
    value: "MONTHLY",
    label: "Monthly",
    description:
      "Repeats every month. When marked completed, a new pending payment is auto-created for next month.",
  },
  {
    value: "ONE_TIME",
    label: "One Time",
    description:
      "Runs only once. When marked completed, it will not be recreated again.",
  },
];

function AddRecurringPaymentModal({
  isOpen,
  accounts,
  error,
  isSubmitting,
  isDeleting = false,
  title = "Add Recurring Payment",
  description = "Configure recurring obligations with amount and due date.",
  submitLabel = "Add Payment",
  deleteLabel = "Delete Payment",
  initialValues,
  goals,
  onClose,
  onCreate,
  onDelete,
}) {
  const [formState, setFormState] = useState(() =>
    buildInitialForm(initialValues),
  );

  const accountOptions = useMemo(() => accounts || [], [accounts]);
  const goalOptions = useMemo(() => goals || [], [goals]);
  const hasGoalOptions = goalOptions.length > 0 || Boolean(formState.goal_id);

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
            <h2>{title}</h2>
            <p>{description}</p>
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
            Payment Title
          </label>
          <input
            id="title"
            name="title"
            className={styles.input}
            placeholder="e.g. Office Rent"
            value={formState.title}
            onChange={handleChange}
            required
          />

          <div className={styles.twoCol}>
            <div>
              <label className={styles.label} htmlFor="account_id">
                Account
              </label>
              <select
                id="account_id"
                name="account_id"
                className={styles.input}
                value={formState.account_id}
                onChange={handleChange}
                required
              >
                <option value="">Select account</option>
                {accountOptions.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={styles.label} htmlFor="goal_id">
                Goal
              </label>
              {hasGoalOptions ? (
                <select
                  id="goal_id"
                  name="goal_id"
                  className={styles.input}
                  value={formState.goal_id}
                  onChange={handleChange}
                >
                  <option value="">No goal</option>
                  {goalOptions.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.title}
                    </option>
                  ))}
                </select>
              ) : (
                <div className={styles.emptyGoalState}>
                  <p>No goals available yet.</p>
                  <span>Create a goal first to link this payment.</span>
                </div>
              )}
            </div>
          </div>

          <label className={styles.label} htmlFor="due_date">
            Due Date
          </label>
          <input
            id="due_date"
            name="due_date"
            className={styles.input}
            type="date"
            value={formState.due_date}
            onChange={handleChange}
            required
          />

          <label className={styles.label} htmlFor="amount">
            Amount
          </label>
          <div className={styles.balanceWrap}>
            <input
              id="amount"
              name="amount"
              className={styles.balanceInput}
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={formState.amount}
              onChange={handleChange}
              required
            />
            <span className={styles.balanceSuffix}>AZN</span>
          </div>

          <label className={styles.label}>Payment Type</label>
          <div className={styles.frequencyGrid}>
            {paymentTypeOptions.map((option) => (
              <label key={option.value} className={styles.frequencyOption}>
                <input
                  type="radio"
                  name="frequency"
                  value={option.value}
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
                  {isDeleting ? "Deleting..." : deleteLabel}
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
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : submitLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddRecurringPaymentModal;
