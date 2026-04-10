import styles from "./FinancialHealthSummaryCard.module.css";

function FinancialHealthSummaryCard({
  availableBalance,
  availableBalanceValue,
  monthlyIncome,
  pendingDebts,
  ratioValue,
  ratioLabel,
}) {
  const safeRatio = Math.min(100, Math.max(0, Number(ratioValue) || 0));
  const safeBalance = Number(availableBalanceValue || 0);
  const balanceTone =
    safeBalance >= 0 ? styles.balancePositive : styles.balanceNegative;

  return (
    <article className={styles.card}>
      <p className={styles.kicker}>Financial Integrity Index</p>
      <div className={styles.topRow}>
        <h3>Financial Health Summary</h3>
        <div className={styles.cornerMetrics}>
          <div className={styles.cornerMetric}>
            <span>Monthly Expenses</span>
            <strong className={styles.debt}>{pendingDebts}</strong>
          </div>
          <div className={styles.cornerMetric}>
            <span>Monthly Income</span>
            <strong className={styles.income}>{monthlyIncome}</strong>
          </div>
        </div>
      </div>

      <div className={styles.balanceStage}>
        <p className={styles.balanceLabel}>Available Balance</p>
        <strong className={`${styles.balanceValue} ${balanceTone}`}>
          {availableBalance}
        </strong>
      </div>

      <div className={styles.progressWrap}>
        <div className={styles.progressBar}>
          <span
            className={styles.progressFill}
            style={{ width: `${safeRatio}%` }}
          />
        </div>
        <div className={styles.progressMeta}>
          <span>Ratio of Assets to Liabilities</span>
          <strong>{ratioLabel}</strong>
        </div>
      </div>
    </article>
  );
}

export default FinancialHealthSummaryCard;
