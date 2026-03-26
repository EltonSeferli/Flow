import Button from "../button/Button";
import styles from "./UpgradePlanCard.module.css";

function UpgradePlanCard() {
  return (
    <article className={styles.card}>
      <h3>Secure your financial future with smart analytics.</h3>
      <Button variant="secondary" size="sm" className={styles.planBtn}>
        Upgrade Plan
      </Button>
    </article>
  );
}

export default UpgradePlanCard;
