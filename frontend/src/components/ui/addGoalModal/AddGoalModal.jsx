import { useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import Input from "../input/Input";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./AddGoalModal.module.css";

const initialForm = {
  title: "",
  description: "",
  targetAmount: "",
};

function AddGoalModal({ isOpen, onClose, onCreate, isSubmitting = false }) {
  const { t } = useTranslate();
  const [formState, setFormState] = useState(initialForm);
  const [error, setError] = useState("");

  if (!isOpen) {
    return null;
  }

  const handleClose = () => {
    setFormState(initialForm);
    setError("");
    onClose();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const targetAmount = Number(formState.targetAmount);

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

    setError("");

    onCreate(
      {
        title: formState.title.trim(),
        description: formState.description.trim() || null,
        target_amount: targetAmount,
      },
      () => {
        setFormState(initialForm);
      },
    );
  };

  return (
    <div className={styles.backdrop} role="presentation" onClick={handleClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-goal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.head}>
          <div>
            <h2 id="add-goal-title">
              {t("goals.defineNewGoal", "Define a New Goal")}
            </h2>
            <p>
              {t(
                "components.goalModal.addSubtitle",
                "Create a target and track your progress from day one.",
              )}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label={t(
              "components.goalModal.closeAddAria",
              "Close add goal modal",
            )}
          >
            <CloseRoundedIcon sx={{ fontSize: 24 }} />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.label} htmlFor="title">
            {t("components.goalModal.goalTitle", "Goal Title")}
          </label>
          <Input
            id="title"
            name="title"
            className={styles.input}
            placeholder={t(
              "components.goalModal.goalTitlePlaceholder",
              "e.g. New Laptop (MacBook Pro)",
            )}
            value={formState.title}
            onChange={handleChange}
            required
          />

          <label className={styles.label} htmlFor="description">
            {t("components.goalModal.description", "Description")}
          </label>
          <Input
            id="description"
            name="description"
            className={styles.input}
            placeholder={t(
              "components.goalModal.descriptionPlaceholder",
              "e.g. Personal Productivity Upgrade",
            )}
            value={formState.description}
            onChange={handleChange}
          />

          <label className={styles.label} htmlFor="targetAmount">
            {t("components.goalModal.targetAmount", "Target Amount")}
          </label>
          <div className={styles.amountWrap}>
            <Input
              id="targetAmount"
              name="targetAmount"
              type="number"
              variant="bare"
              min="1"
              step="0.01"
              className={styles.amountInput}
              placeholder="0.00"
              value={formState.targetAmount}
              onChange={handleChange}
              required
            />
            <span>AZN</span>
          </div>

          {error ? <p className={styles.error}>{error}</p> : null}

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t("common.saving", "Saving...")
                : t("components.goalModal.createGoal", "Create Goal")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddGoalModal;
