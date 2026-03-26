import styles from "./TransactionStatCard.module.css";

function TransactionStatCard({
  title,
  amount,
  trend,
  trendType = "positive",
  icon,
}) {
  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <p className={styles.title}>{title}</p>
        <span className={styles.iconWrap}>{icon}</span>
      </div>
      <h3 className={styles.amount}>{amount}</h3>
      <p className={`${styles.trend} ${styles[trendType]}`}>{trend}</p>
    </article>
  );
}

export default TransactionStatCard;
