import { useNavigate } from "react-router-dom";
import Button from "../button/Button";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./RecurringBurdenInsightCard.module.css";

function RecurringBurdenInsightCard({
  burdenPercent = 0,
  monthlyIncome = 0,
  monthlyBurden = 0,
}) {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const safePercent = Math.max(0, Math.min(100, Number(burdenPercent) || 0));
  const isHealthy = safePercent < 30;
  const statusText = isHealthy
    ? t("components.recurringBurden.healthy", "Healthy")
    : t("components.recurringBurden.warning", "Warning");
  const statusClass = isHealthy ? styles.statusHealthy : styles.statusWarning;

  return (
    <article className={styles.card}>
      <h3>
        {t("components.recurringBurden.title", "Monthly Recurring Burden")}
      </h3>
      <p className={styles.description}>
        {t(
          "components.recurringBurden.description",
          "Your monthly recurring payments are {percent}% of your income.",
          { percent: safePercent.toFixed(1) },
        )}
      </p>
      <div className={styles.details}>
        <div>
          <span>
            {t("components.recurringBurden.monthlyBurden", "Monthly Burden")}
          </span>
          <strong>
            {monthlyBurden.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            AZN
          </strong>
        </div>
        <div>
          <span>
            {t("components.recurringBurden.monthlyIncome", "Monthly Income")}
          </span>
          <strong>
            {monthlyIncome.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            AZN
          </strong>
        </div>
      </div>
      <div className={`${styles.statusBadge} ${statusClass}`}>{statusText}</div>
      <Button
        variant="secondary"
        size="sm"
        className={styles.ctaBtn}
        onClick={() => navigate("/statistics")}
      >
        {t("components.recurringBurden.openStatistics", "Open Statistics")}
      </Button>
    </article>
  );
}

export default RecurringBurdenInsightCard;
