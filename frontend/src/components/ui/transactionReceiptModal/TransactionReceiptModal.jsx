import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import styles from "./TransactionReceiptModal.module.css";

function TransactionReceiptModal({ isOpen, transaction, onClose }) {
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
            aria-label="Download receipt as JPEG"
            title="Download JPEG"
            disabled={isDownloading}
          >
            <DownloadRoundedIcon sx={{ fontSize: 20 }} />
          </button>

          <button
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            aria-label="Close receipt"
            title="Close"
          >
            <CloseRoundedIcon sx={{ fontSize: 20 }} />
          </button>
        </div>

        <article className={styles.receipt} ref={receiptRef}>
          <p className={styles.kicker}>FINANCEX RECEIPT</p>
          <h2 id="transaction-receipt-title">Transaction Summary</h2>

          <div className={styles.totalCard}>
            <span>Total</span>
            <strong>{transaction.amount}</strong>
          </div>

          <div className={styles.grid}>
            <div>
              <span>Date</span>
              <strong>{transaction.date}</strong>
            </div>
            <div>
              <span>Type</span>
              <strong>{transaction.type}</strong>
            </div>
            <div>
              <span>Description</span>
              <strong>{transaction.description}</strong>
            </div>
            <div>
              <span>Category</span>
              <strong>{transaction.category}</strong>
            </div>
            <div>
              <span>From Account</span>
              <strong>{transaction.from}</strong>
            </div>
            <div>
              <span>To Account</span>
              <strong>{transaction.to}</strong>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

export default TransactionReceiptModal;
