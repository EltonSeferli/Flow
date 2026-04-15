import { useEffect, useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import styles from "./EditGoalModal.module.css";

const createInitialForm = (goal) => ({
  title: goal?.title || "",
  description: goal?.description || "",
  targetAmount:
    goal?.target_amount !== undefined && goal?.target_amount !== null
      ? String(goal.target_amount)
      : "",
  currentAmount:
    goal?.current_amount !== undefined && goal?.current_amount !== null
      ? String(goal.current_amount)
      : "0",
});

function EditGoalModal({
  isOpen,
  goal,
  onClose,
  onSave,
  isSubmitting = false,
}) {
  const [formState, setFormState] = useState(createInitialForm(goal));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setFormState(createInitialForm(goal));
    setError("");
  }, [goal, isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleClose = () => {
    setError("");
    onClose?.();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const targetAmount = Number(formState.targetAmount);
    const currentAmount = Number(formState.currentAmount);

    if (!formState.title.trim()) {
      setError("Goal title is required.");
      return;
    }

    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      setError("Target amount must be greater than 0.");
      return;
    }

    if (!Number.isFinite(currentAmount) || currentAmount < 0) {
      setError("Current amount must be 0 or greater.");
      return;
    }

    if (currentAmount > targetAmount) {
      setError("Current amount cannot exceed target amount.");
      return;
    }

    setError("");

    onSave?.(
      {
        title: formState.title.trim(),
        description: formState.description.trim() || null,
        target_amount: targetAmount,
        current_amount: currentAmount,
      },
      () => {
        setError("");
      },
    );
  };

  return (
    <div className={styles.backdrop} role="presentation" onClick={handleClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-goal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.head}>
          <div>
            <h2 id="edit-goal-title">Edit Goal</h2>
            <p>
              Update goal details and progress to keep projections accurate.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label="Close edit goal modal"
          >
            <CloseRoundedIcon sx={{ fontSize: 24 }} />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.label} htmlFor="edit-goal-title-input">
            Goal Title
          </label>
          <input
            id="edit-goal-title-input"
            name="title"
            className={styles.input}
            value={formState.title}
            onChange={handleChange}
            required
          />

          <label className={styles.label} htmlFor="edit-goal-description-input">
            Description
          </label>
          <input
            id="edit-goal-description-input"
            name="description"
            className={styles.input}
            value={formState.description}
            onChange={handleChange}
          />

          <div className={styles.twoCol}>
            <div>
              <label className={styles.label} htmlFor="edit-goal-target-input">
                Target Amount
              </label>
              <div className={styles.amountWrap}>
                <input
                  id="edit-goal-target-input"
                  name="targetAmount"
                  type="number"
                  min="1"
                  step="0.01"
                  className={styles.amountInput}
                  value={formState.targetAmount}
                  onChange={handleChange}
                  required
                />
                <span>AZN</span>
              </div>
            </div>

            <div>
              <label className={styles.label} htmlFor="edit-goal-current-input">
                Current Amount
              </label>
              <div className={styles.amountWrap}>
                <input
                  id="edit-goal-current-input"
                  name="currentAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  className={styles.amountInput}
                  value={formState.currentAmount}
                  onChange={handleChange}
                  required
                />
                <span>AZN</span>
              </div>
            </div>
          </div>

          {error ? <p className={styles.error}>{error}</p> : null}

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditGoalModal;
