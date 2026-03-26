import styles from "./FinancialHealthSummaryCard.module.css";

function FinancialHealthSummaryCard() {
  return (
    <article className={styles.card}>
      <p className={styles.kicker}>Financial Integrity Index</p>
      <div className={styles.topRow}>
        <h3>Financial Health Summary</h3>
        <div className={styles.metrics}>
          <div>
            <p>Available Balance</p>
            <strong>$142,850.00</strong>
          </div>
          <div>
            <p>Pending Debts</p>
            <strong className={styles.debt}>$12,400.00</strong>
          </div>
        </div>
      </div>

      <div className={styles.progressWrap}>
        <div className={styles.progressBar}>
          <span className={styles.progressFill} />
        </div>
        <div className={styles.progressMeta}>
          <span>Ratio of Assets to Liabilities</span>
          <strong>Excellent (11.5x Coverage)</strong>
        </div>
      </div>
    </article>
  );
}

export default FinancialHealthSummaryCard;
