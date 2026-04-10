import { useState } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import ErrorBanner from "../errorBanner/ErrorBanner";
import styles from "./ChangeRecurringStatusModal.module.css";

const STATUS_OPTIONS = [
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

function ChangeRecurringStatusModal({
  isOpen,
  payment,
  error,
  isSubmitting,
  onClose,
  onSubmit,
}) {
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
            <h2>Change Status</h2>
            <p>Update status for {payment.name}.</p>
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
            New Status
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
                {option.label}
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
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Status"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ChangeRecurringStatusModal;
