import { useEffect, useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import Input from "../input/Input";
import { useTranslate } from "../../../context/TranslateContext";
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
  onDelete,
  isSubmitting = false,
  isDeleting = false,
}) {
  const { t } = useTranslate();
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
      setError(
        t("components.goalModal.goalTitleRequired", "Goal title is required."),
      );
      return;
    }

    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      setError(
        t(
          "components.goalModal.targetAmountGreaterThanZero",
          "Target amount must be greater than 0.",
        ),
      );
      return;
    }

    if (!Number.isFinite(currentAmount) || currentAmount < 0) {
      setError(
        t(
          "components.goalModal.currentAmountMin",
          "Current amount must be 0 or greater.",
        ),
      );
      return;
    }

    if (currentAmount > targetAmount) {
      setError(
        t(
          "components.goalModal.currentAmountExceedsTarget",
          "Current amount cannot exceed target amount.",
        ),
      );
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
            <h2 id="edit-goal-title">
              {t("components.goalModal.editGoal", "Edit Goal")}
            </h2>
            <p>
              {t(
                "components.goalModal.editSubtitle",
                "Update goal details and progress to keep projections accurate.",
              )}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label={t(
              "components.goalModal.closeEditAria",
              "Close edit goal modal",
            )}
          >
            <CloseRoundedIcon sx={{ fontSize: 24 }} />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.label} htmlFor="edit-goal-title-input">
            {t("components.goalModal.goalTitle", "Goal Title")}
          </label>
          <Input
            id="edit-goal-title-input"
            name="title"
            className={styles.input}
            value={formState.title}
            onChange={handleChange}
            required
          />

          <label className={styles.label} htmlFor="edit-goal-description-input">
            {t("components.goalModal.description", "Description")}
          </label>
          <Input
            id="edit-goal-description-input"
            name="description"
            className={styles.input}
            value={formState.description}
            onChange={handleChange}
          />

          <div className={styles.twoCol}>
            <div>
              <label className={styles.label} htmlFor="edit-goal-target-input">
                {t("components.goalModal.targetAmount", "Target Amount")}
              </label>
              <div className={styles.amountWrap}>
                <Input
                  id="edit-goal-target-input"
                  name="targetAmount"
                  type="number"
                  variant="bare"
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
                {t("components.goalModal.currentAmount", "Current Amount")}
              </label>
              <div className={styles.amountWrap}>
                <Input
                  id="edit-goal-current-input"
                  name="currentAmount"
                  type="number"
                  variant="bare"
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
              className={styles.deleteBtn}
              onClick={() => onDelete?.()}
              disabled={isSubmitting || isDeleting}
            >
              {isDeleting
                ? t("components.goalModal.deleting", "Deleting...")
                : t("common.delete", "Delete")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleClose}
              disabled={isSubmitting || isDeleting}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting || isDeleting}>
              {isSubmitting
                ? t("common.saving", "Saving...")
                : t("recurring.saveChanges", "Save Changes")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditGoalModal;
