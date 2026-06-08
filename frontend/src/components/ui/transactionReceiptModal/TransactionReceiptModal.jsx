import { useRef, useState, useEffect } from "react";
import html2canvas from "html2canvas";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./TransactionReceiptModal.module.css";

function BarcodeCanvas({ code }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const W = canvas.offsetWidth || 320;
    const H = 60;
    canvas.width = W;
    canvas.height = H;

    function charBits(c) {
      const n = c.charCodeAt(0);
      return Array.from({ length: 7 }, (_, i) => (n >> (6 - i)) & 1);
    }

    const bits = [1, 0, 1]; // start guard
    for (const ch of code) {
      bits.push(...charBits(ch), 0);
    }
    bits.push(1, 0, 1); // end guard

    const mw = W / bits.length;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    bits.forEach((bit, i) => {
      if (!bit) return;
      const isGuard = i < 3 || i >= bits.length - 3;
      ctx.fillStyle = "#1a1a1a";
      ctx.fillRect(
        Math.floor(i * mw),
        0,
        Math.max(1, Math.ceil(mw)),
        isGuard ? H : H - 10,
      );
    });
  }, [code]);

  return (
    <canvas ref={canvasRef} className={styles.barcode} aria-hidden="true" />
  );
}

function TransactionReceiptModal({ isOpen, transaction, onClose }) {
  const { t } = useTranslate();
  const receiptRef = useRef(null);
  const [isDownloading, setIsDownloading] = useState(false);

  if (!isOpen || !transaction) {
    return null;
  }

  const totalLabel = String(transaction.amount || "-");
  const paymentMethod = transaction.paymentMethod || "Digital Wallet";
  const status = transaction.status || "SUCCESSFUL";
  const receiptCode = `#FLW-${String(transaction.id || "000000").padStart(8, "0")}`;
  const barcodeData = String(transaction.id || "0000000000");
  const operationLabel = transaction.type || "Expense";
  const receiptTitle = "RECEIPT";

  const handleDownload = async () => {
    if (!receiptRef.current) return;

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
          <header className={styles.header}>
            <p className={styles.separatorText} aria-hidden="true">
              ****************************************
            </p>
            <h2 id="transaction-receipt-title">{receiptTitle}</h2>
            <p className={styles.separatorText} aria-hidden="true">
              ****************************************
            </p>
            <h3 className={styles.companyName}>FLOW FINTECH</h3>
            <p className={styles.companyMeta}>Baku, Azerbaijan</p>
            <p className={styles.companyMeta}>Operation: {operationLabel}</p>
          </header>

          <div className={styles.rule} aria-hidden="true" />

          <section className={styles.details} aria-label="Receipt details">
            <div className={styles.metaBlock}>
              <span>Description:</span>
              <strong>{transaction.description}</strong>
            </div>
            <div className={styles.metaBlock}>
              <span>From Account:</span>
              <strong>{transaction.from}</strong>
            </div>
            <div className={styles.metaBlock}>
              <span>Category:</span>
              <strong>{transaction.category}</strong>
            </div>
            <div className={styles.metaBlock}>
              <span>Date:</span>
              <strong>{transaction.date}</strong>
            </div>
          </section>

          <div className={styles.rule} aria-hidden="true" />

          <section className={styles.lineItems} aria-label="Receipt line items">
            <div className={styles.itemRow}>
              <span className={styles.itemName}>
                1x {transaction.description}
              </span>
              <span className={styles.itemAmount}>{totalLabel}</span>
            </div>
          </section>

          <div className={styles.rule} aria-hidden="true" />

          <section className={styles.totalBlock} aria-label="Transaction total">
            <div className={styles.totalRow}>
              <span>TOTAL</span>
              <strong>{totalLabel}</strong>
            </div>
            <div className={styles.metaTotals}>
              <div>
                <span>Payment Method</span>
                <strong>{paymentMethod}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{status}</strong>
              </div>
            </div>
          </section>

          <div className={styles.rule} aria-hidden="true" />

          <footer className={styles.footer}>
            <p className={styles.thankYou}>THANK YOU</p>
            <p className={styles.separatorText} aria-hidden="true">
              ****************************************
            </p>
            <BarcodeCanvas code={barcodeData} />
            <p className={styles.receiptCode}>{receiptCode}</p>
          </footer>
        </article>
      </div>
    </div>
  );
}

export default TransactionReceiptModal;
