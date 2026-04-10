import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "../button/Button";
import ErrorBanner from "../errorBanner/ErrorBanner";
import styles from "./EditAccountModal.module.css";

function EditAccountModal({
  isOpen,
  formState,
  error,
  isSaving,
  onChange,
  onClose,
  onSave,
  onDelete,
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className={styles.backdrop} role="presentation">
      <div className={styles.modal} role="dialog" aria-modal="true">
        <div className={styles.head}>
          <div>
            <h2>Edit Account Details</h2>
            <p>Modify account settings and balance information.</p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <CloseRoundedIcon sx={{ fontSize: 24 }} />
          </button>
        </div>

        <div className={styles.body}>
          <label className={styles.label} htmlFor="edit-name">
            Account Name
          </label>
          <input
            id="edit-name"
            name="name"
            className={styles.input}
            value={formState.name}
            onChange={onChange}
          />

          <div className={styles.twoCol}>
            <div>
              <label className={styles.label} htmlFor="edit-type">
                Account Type
              </label>
              <select
                id="edit-type"
                name="type"
                className={styles.input}
                value={formState.type}
                onChange={onChange}
              >
                <option value="BANK">Bank</option>
                <option value="CASH">Cash</option>
                <option value="CREDIT">Credit</option>
              </select>
            </div>

            <div>
              <label className={styles.label} htmlFor="edit-currency">
                Currency
              </label>
              <select
                id="edit-currency"
                name="currency"
                className={styles.input}
                value={formState.currency}
                onChange={onChange}
              >
                <option value="AZN">AZN</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
          </div>

          <label className={styles.label} htmlFor="edit-balance">
            Current Balance
          </label>
          <div className={styles.balanceWrap}>
            <input
              id="edit-balance"
              name="balance"
              className={styles.balanceInput}
              value={formState.balance}
              onChange={onChange}
              type="number"
              step="0.01"
            />
            <span className={styles.balanceSuffix}>{formState.currency}</span>
          </div>

          <ErrorBanner message={error} />
        </div>

        <div className={styles.footer}>
          <Button
            type="button"
            variant="secondary"
            className={styles.deleteBtn}
            onClick={onDelete}
          >
            Delete Account
          </Button>

          <div className={styles.rightActions}>
            <Button
              type="button"
              variant="secondary"
              className={styles.cancelBtn}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button onClick={onSave} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EditAccountModal;
