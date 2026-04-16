import { useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import ErrorBanner from "../errorBanner/ErrorBanner";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./ChangeRecurringStatusModal.module.css";

const STATUS_OPTIONS = [
  {
    value: "COMPLETED",
    key: "components.changeRecurringStatusModal.completed",
  },
  {
    value: "CANCELLED",
    key: "components.changeRecurringStatusModal.cancelled",
  },
];

function ChangeRecurringStatusModal({
  isOpen,
  payment,
  error,
  isSubmitting,
  onClose,
  onSubmit,
}) {
  const { t } = useTranslate();
  const [status, setStatus] = useState("COMPLETED");

  if (!isOpen || !payment) {
    return null;
  }

  const handleClose = () => {
    setStatus("COMPLETED");
    onClose();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(status, () => {
      setStatus("COMPLETED");
    });
  };

  return (
    <div className={styles.backdrop} role="presentation">
      <div className={styles.modal} role="dialog" aria-modal="true">
        <div className={styles.head}>
          <div>
            <h2>
              {t(
                "components.changeRecurringStatusModal.title",
                "Change Status",
              )}
            </h2>
            <p>
              {t(
                "components.changeRecurringStatusModal.subtitle",
                "Update status for {name}.",
                {
                  name: payment.name,
                },
              )}
            </p>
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
          <label className={styles.label} htmlFor="status">
            {t("components.changeRecurringStatusModal.newStatus", "New Status")}
          </label>
          <select
            id="status"
            className={styles.input}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            required
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(
                  option.key,
                  option.value === "COMPLETED" ? "Completed" : "Cancelled",
                )}
              </option>
            ))}
          </select>

          <ErrorBanner message={error} />

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              className={styles.cancelBtn}
              onClick={handleClose}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t("common.saving", "Saving...")
                : t(
                    "components.changeRecurringStatusModal.saveStatus",
                    "Save Status",
                  )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ChangeRecurringStatusModal;
