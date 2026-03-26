import styles from "./MiniStatCard.module.css";

function MiniStatCard({ title, value, accent = "default", badge }) {
  return (
    <article className={`${styles.card} ${styles[accent]}`}>
      <div className={styles.row}>
        <h4>{title}</h4>
        {badge ? <span className={styles.badge}>{badge}</span> : null}
      </div>
      <p className={styles.value}>{value}</p>
      <div className={styles.underline} />
    </article>
  );
}

export default MiniStatCard;
