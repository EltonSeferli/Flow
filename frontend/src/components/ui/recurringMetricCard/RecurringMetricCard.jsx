import styles from "./RecurringMetricCard.module.css";

function RecurringMetricCard({ label, value, subText }) {
  return (
    <article className={styles.card}>
      <p className={styles.label}>{label}</p>
      <p className={styles.value}>{value}</p>
      <p className={styles.subText}>{subText}</p>
    </article>
  );
}

export default RecurringMetricCard;
