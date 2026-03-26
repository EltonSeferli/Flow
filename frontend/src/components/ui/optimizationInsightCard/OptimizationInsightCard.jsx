import Button from "../button/Button";
import styles from "./OptimizationInsightCard.module.css";

function OptimizationInsightCard() {
  return (
    <article className={styles.card}>
      <h3>Optimization Insight</h3>
      <p>
        We noticed 3 subscriptions have overlapping features. Consolidating your
        cloud storage and media plans could save you{" "}
        <strong>$240.00 annually</strong>.
      </p>
      <Button variant="secondary" size="sm" className={styles.cta}>
        View Analysis
      </Button>
    </article>
  );
}

export default OptimizationInsightCard;
