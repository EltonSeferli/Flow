import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./TransactionReceiptModal.module.css";

function TransactionReceiptModal({ isOpen, transaction, onClose }) {
  const { t } = useTranslate();
  const receiptRef = useRef(null);
  const [isDownloading, setIsDownloading] = useState(false);

  if (!isOpen || !transaction) {
    return null;
  }

  const handleDownload = async () => {
    if (!receiptRef.current) {
      return;
    }

    try {
      setIsDownloading(true);

      const canvas = await html2canvas(receiptRef.current, {
        backgroundColor: "#ffffff",
        scale: 2,
      });

      const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
      const anchor = document.createElement("a");
      anchor.href = dataUrl;
      anchor.download = `transaction-receipt-${transaction.id}.jpeg`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className={styles.backdrop} role="presentation" onClick={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-receipt-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.modalActions}>
          <button
            type="button"
            className={styles.iconButton}
            onClick={handleDownload}
            aria-label={t(
              "components.transactionReceipt.downloadAria",
              "Download receipt as JPEG",
            )}
            title={t("components.transactionReceipt.download", "Download JPEG")}
            disabled={isDownloading}
          >
            <DownloadRoundedIcon sx={{ fontSize: 20 }} />
          </button>

          <button
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            aria-label={t(
              "components.transactionReceipt.closeAria",
              "Close receipt",
            )}
            title={t("common.close", "Close")}
          >
            <CloseRoundedIcon sx={{ fontSize: 20 }} />
          </button>
        </div>

        <article className={styles.receipt} ref={receiptRef}>
          <p className={styles.kicker}>
            {t("components.transactionReceipt.kicker", "FINANCEX RECEIPT")}
          </p>
          <h2 id="transaction-receipt-title">
            {t("components.transactionReceipt.title", "Transaction Summary")}
          </h2>

          <div className={styles.totalCard}>
            <span>{t("components.transactionReceipt.total", "Total")}</span>
            <strong>{transaction.amount}</strong>
          </div>

          <div className={styles.grid}>
            <div>
              <span>{t("components.ledgerTable.date", "Date")}</span>
              <strong>{transaction.date}</strong>
            </div>
            <div>
              <span>{t("components.ledgerTable.type", "Type")}</span>
              <strong>{transaction.type}</strong>
            </div>
            <div>
              <span>
                {t("components.addRecordModal.description", "Description")}
              </span>
              <strong>{transaction.description}</strong>
            </div>
            <div>
              <span>{t("components.addRecordModal.category", "Category")}</span>
              <strong>{transaction.category}</strong>
            </div>
            <div>
              <span>
                {t("components.addRecordModal.fromAccount", "From Account")}
              </span>
              <strong>{transaction.from}</strong>
            </div>
            <div>
              <span>
                {t("components.addRecordModal.toAccount", "To Account")}
              </span>
              <strong>{transaction.to}</strong>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

export default TransactionReceiptModal;
