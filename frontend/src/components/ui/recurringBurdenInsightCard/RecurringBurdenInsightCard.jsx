import { useNavigate } from "react-router-dom";
import Button from "../button/Button";
import styles from "./RecurringBurdenInsightCard.module.css";

function RecurringBurdenInsightCard({ burdenPercent = 0, monthlyIncome = 0, monthlyBurden = 0 }) {
  const navigate = useNavigate();
  const safePercent = Math.max(0, Math.min(100, Number(burdenPercent) || 0));
  const isHealthy = safePercent < 30;
  const statusText = isHealthy ? "Healthy" : "Warning";
  const statusClass = isHealthy ? styles.statusHealthy : styles.statusWarning;

  return (
    <article className={styles.card}>
      <h3>Monthly Recurring Burden</h3>
      <p className={styles.description}>
        Your monthly recurring payments are <strong>{safePercent.toFixed(1)}%</strong> of your
        income.
      </p>
      <div className={styles.details}>
        <div>
          <span>Monthly Burden</span>
          <strong>{monthlyBurden.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} AZN</strong>
        </div>
        <div>
          <span>Monthly Income</span>
          <strong>{monthlyIncome.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} AZN</strong>
        </div>
      </div>
      <div className={`${styles.statusBadge} ${statusClass}`}>
        {statusText}
      </div>
      <Button
        variant="secondary"
        size="sm"
        className={styles.ctaBtn}
        onClick={() => navigate("/statistics")}
      >
        Open Statistics
      </Button>
    </article>
  );
}

export default RecurringBurdenInsightCard;
