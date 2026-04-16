import Button from "../button/Button";
import { useTranslate } from "../../../context/TranslateContext";
import styles from "./OptimizationInsightCard.module.css";

function OptimizationInsightCard() {
  const { t } = useTranslate();

  return (
    <article className={styles.card}>
      <h3>
        {t("components.optimizationInsight.title", "Optimization Insight")}
      </h3>
      <p>
        {t(
          "components.optimizationInsight.description",
          "We noticed 3 subscriptions have overlapping features. Consolidating your cloud storage and media plans could save you",
        )}{" "}
        <strong>$240.00 annually</strong>.
      </p>
      <Button variant="secondary" size="sm" className={styles.cta}>
        {t("components.optimizationInsight.viewAnalysis", "View Analysis")}
      </Button>
    </article>
  );
}

export default OptimizationInsightCard;
