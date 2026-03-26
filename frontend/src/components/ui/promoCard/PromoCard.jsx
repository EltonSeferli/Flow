import Button from "../button/Button";
import styles from "./PromoCard.module.css";

function PromoCard() {
  return (
    <article className={styles.promoCard}>
      <h3>Grow your savings with fixed deposits</h3>
      <p>
        Earn up to 6.5% APY with our premium investment accounts. Start planning
        your future today.
      </p>
      <Button variant="secondary" size="md">
        Explore Investments
      </Button>
    </article>
  );
}

export default PromoCard;
