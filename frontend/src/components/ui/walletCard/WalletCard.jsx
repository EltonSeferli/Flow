import styles from "./WalletCard.module.css";

function WalletCard({ icon, title, amount, note, tone = "neutral" }) {
  return (
    <article className={`${styles.card} ${styles[tone]}`}>
      <div className={styles.topRow}>
        <span className={styles.iconWrap}>{icon}</span>
      </div>
      <p className={styles.title}>{title}</p>
      <h3 className={styles.amount}>{amount}</h3>
      <p className={styles.note}>{note}</p>
    </article>
  );
}

export default WalletCard;
