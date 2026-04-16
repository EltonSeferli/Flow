import Button from "../button/Button";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./ConfirmModal.module.css";

function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  isLoading = false,
  variant = "danger",
}) {
  const { t } = useTranslate();
  const resolvedTitle =
    title || t("components.confirmModal.title", "Are you sure?");
  const resolvedMessage =
    message ||
    t("components.confirmModal.message", "Please confirm this action.");
  const resolvedConfirmLabel =
    confirmLabel || t("components.confirmModal.confirm", "Confirm");
  const resolvedCancelLabel = cancelLabel || t("common.cancel", "Cancel");

  if (!isOpen) {
    return null;
  }

  return (
    <div className={styles.backdrop} role="presentation" onClick={onCancel}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label={resolvedTitle}
        onClick={(event) => event.stopPropagation()}
      >
        <h3 className={styles.title}>{resolvedTitle}</h3>
        <p className={styles.message}>{resolvedMessage}</p>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={isLoading}
          >
            {resolvedCancelLabel}
          </Button>
          <Button
            type="button"
            className={variant === "danger" ? styles.confirmDanger : ""}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading
              ? t("components.confirmModal.pleaseWait", "Please wait...")
              : resolvedConfirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
